# 07. Sources for anatomy terms and facts

Issue 9. First written 2026-12-20, repaired the same day after three failed reviews. This is not legal advice. Where a licence is unclear, the text says "unclear".

"Opened" means the author read the text of the file or page named and writes where. Nothing here comes from a keyword count or from model memory. Where a statement comes from a review report and was not read again, the text says so.

Short answer:

- **Main source for facts: StatPearls**, chapter by chapter. It is current, it has a reference list, and its licence (CC BY-NC-ND 4.0) lets us cite and restate facts but not copy, translate or adapt its text or pictures (section 3). In the 22 chapters read, it gave origin, insertion, nerve, artery and action for most single muscles. It gives only group-level answers for the deep back, the larynx and the abdominal wall (section 5).
- **Second source: one that is independent for that claim.** Two texts that go back to the same passage count as one (section 4). Wikipedia and Wikidata never count. Gray 1918 counts as a second source for a claim only under the limits in section 4.
- **Russian terms: Kolesnikov** (Russian Terminologia Anatomica) has terms for bones, joints, muscles, arteries and nerves, with a TA98 code and a page (section 2).
- **A fact with one source, or with a disagreement nobody could resolve, is not published.** It is a visible gap (decision 0004).
- The rules are in [decision 0004](../decisions/0004-anatomy-sources.md). Instructions for authors and reviewers are in [spec 9](../specs/9-anatomy-sources.md).

## 1. The 86 labels without a Russian term (acceptance line 2)

### What the 86 were

[Research 03](03-3d-model-and-tools.md) section 5 counted **231 model names** in Z-Anatomy and found 145 with a Russian label in Wikidata. The other **86** had none. The 231 names include heads, parts and bellies of muscles. Issue 3 then built a different list: **242 whole muscles** from the TA2 muscle chapter ([research 05](05-coverage-gaps.md) section 2.1). Counting the two lists against each other gives different numbers, so 242 records do not by themselves cover the 86.

### What I counted

From `docs/model-report/report.json`, `docs/model-report/mapping.json`, `src/data/muscles.json` and the pinned `TA2.csv` (Z-Anatomy commit `4a317a3b`):

| Check | Result |
| --- | --- |
| Records in `muscles.json` | 242 |
| `names.ru` from `kolesnikov-ta-ru` | 239 |
| `names.ru` from `mkgtu-anatomy-helper` | 2 (TA2 2682, 2471) |
| `names.ru` from `paragraph-deep-back-muscles` | 1 (TA2 2260) |
| Distinct model mesh names claimed by the 242 records | 231 |
| of them: whole muscles with a mesh of exactly their name | 179 records |
| of them: whole muscles modelled only as parts (`match: parts`) | 24 records, with 52 part mesh names |
| Part mesh names with a TA2 row | 51 (the 52nd, "Abdominal part of pectoralis major", is printed in brackets as a variant in TA2) |
| Model names not claimed by any record | 113, all bursae, fascia, tendons, tendon sheaths and three bracketed variants. None is a muscle part |

So the 242 records answer **all whole muscles** among the 86: each has a Russian name from a printed list. The part names are **not records**. There are 51 of them. They are the real remainder of the 86 (the heads, bellies and parts such as triceps 2472 to 2474, deltoid 2453 to 2455 and biceps 2465, 2466). The reviewer who found "51 part IDs without a record" was right. My first pass said that 242 covered the 86; that was wrong.

### The 51 part names: where each Russian term is

Source: `Kolesnikov - Terminologia Anatomica 1.pdf` (file in `vendor-models/terminology-ru/`, SHA-256 in section 6). I read the page text layer for every row below, and the page image for p. 52. The text layer has OCR slips (for example `AO4` for `A04`), so each term still needs a look at the page image before use (spec 9, Russian terms).

| TA2 IDs | Part | Kolesnikov code and PDF page | Status |
| --- | --- | --- | --- |
| 2067, 2070 | Orbicularis oculi: palpebral part, orbital part | A04.1.03.014 and .017, p. 43 | Printed |
| 2106, 2107 | Masseter: superficial part, deep part | A04.1.04.003, .004, p. 44 | Printed |
| 2110, 2111 | Lateral pterygoid: superior head, inferior head | A04.1.04.007, .008, p. 44 | Printed |
| 2161, 2163 | Digastric: anterior belly, posterior belly | A04.2.03.003, .004, p. 45 | Printed |
| 2162 | Digastric: intermediate tendon | none | **Not printed. Gap** |
| 2194, 2195 | Cricothyroid: straight part, oblique part | A06.2.08.002, .003, p. 77 | Printed |
| 2200 | Thyro-arytenoid: external part | none (Kolesnikov prints only the thyro-epiglottic part under the muscle, A06.2.08.008) | **Not printed. Gap** |
| 2201 | Thyro-arytenoid: thyro-epiglottic part | A06.2.08.009, p. 77 | Printed |
| 2204 | Oblique arytenoid: ary-epiglottic part | A06.2.08.011, p. 77 | Printed |
| 2227, 2228, 2229 | Trapezius: descending, transverse, ascending | A04.3.01.002 to .004, p. 45 | Printed |
| 2240, 2241 | Lateral intertransversarii lumborum: dorsal, ventral parts | A04.3.01.015, .016, p. 46 | Printed |
| 2302, 2303 | Pectoralis major: clavicular, sternocostal | A04.4.01.003, .004, p. 47 | Printed |
| 2309, 2310 | Levatores costarum: longi, breves | A04.4.01.010, .011, p. 48 | Printed as two separate muscles, not as parts |
| 2453, 2454, 2455 | Deltoid: clavicular, acromial, scapular spinal | A04.6.02.003 to .005, p. 52 | Printed ("spinal part" for 2455) |
| 2465, 2466 | Biceps brachii: long head, short head | A04.6.02.014, .015, p. 52 | Printed |
| 2472, 2473, 2474 | Triceps brachii: long, lateral, medial head | A04.6.02.020 to .022, p. 52 | Printed. TA2 2474 is "medial head" and Kolesnikov prints "Caput mediale; Caput profundum" |
| 2479, 2480 | Pronator teres: superficial head, deep head | A04.6.02.026, .027, p. 52 | **Differs.** Kolesnikov prints humeral head and ulnar head. TA2 has superficial and deep. Do not match by position. Gap until a source says the two pairs are the same |
| 2484, 2485 | Flexor carpi ulnaris: humeral, ulnar head | A04.6.02.031, .032, p. 52 | Printed |
| 2487, 2488 | Flexor digitorum superficialis: humero-ulnar, radial head | A04.6.02.034, .035, p. 52 | Printed |
| 2508, 2509 | Extensor carpi ulnaris: humeral, ulnar head | A04.6.02.046, .047, p. 53 | Printed |
| 2523, 2524 | Flexor pollicis brevis: superficial, deep head | A04.6.02.056, .057, p. 53 | Printed |
| 2527, 2528 | Adductor pollicis: oblique, transverse head | A04.6.02.060, .061, p. 53 | Printed |
| 2639, 2640 | Biceps femoris: long, short head | A04.7.02.033, .034, p. 55 | Printed |
| 2658, 2659 | Gastrocnemius: lateral, medial head | A04.7.02.045, .046, p. 55 | Printed |
| 2674, 2675 | Flexor hallucis brevis: medial, lateral head | A04.7.02.058, .059, p. 55 | Printed (TA2 2674 is medial, 2675 lateral) |
| 2677, 2678 | Adductor hallucis: oblique, transverse head | A04.7.02.061, .062, p. 55 | Printed |

Result: 45 of 51 are printed with the same meaning, 2 (pronator teres, 2479 and 2480) differ, 2 are not printed (2162 intermediate tendon of the digastric, 2200 external part of the thyro-arytenoid), and 2 (levatores costarum, 2309 and 2310) are printed as muscles, not parts. The 45 are 51 minus those 6. How each is sourced, checked and recorded is in spec 9, section "Parts and the missing Russian terms". No schema change is needed to *source* them. To *store* them, `muscles.json` has no place for a part name. That is a follow-up for the tool-builder: either a `parts` list in the record or separate records. This issue changes no schema.

### The three weak whole-muscle names

| TA2 | Name now | Weakness | What I opened | Proposal (not applied here) |
| --- | --- | --- | --- | --- |
| 2260 iliocostalis thoracis | Подвздошно-реберная мышца груди, cited to `paragraph-deep-back-muscles` | A page with no author | Kolesnikov p. 46 prints "Подвздошно-реберная мышца" (A04.3.02.005), "... поясницы" (A04.3.02.006), "Грудная часть" as a part of the lumbar one, and "... шеи" (A04.3.02.009). It prints no "груди" form. `bgmu-muscle-innervation` p. 17 prints "m. iliocostalis (подвздошно-реберная мышца)" for the whole muscle | No printed source has "груди" in the term. **Gap** for the full term. For a fact about the thoracic part, use Kolesnikov's "Грудная часть" with the parent muscle. Proposal for the tool-builder: change the record's name to the printed form, with the record's source set to Kolesnikov. `names.ru.source` takes one citation only, so a second citation cannot be stored |
| 2682 flexor digiti minimi pedis | Короткий сгибатель мизинца стопы, cited to Maikop | Kolesnikov p. 56 (text layer) prints, for A04.7.02.066 "M. flexor digiti minimi brevis", the Russian "Короткий сгибатель большого пальца стопы". That is the misprint: it says big toe. The older Latin form "Musculus flexor digiti minimi brevis" is what Kolesnikov prints, and the label column uses the TA2 form "Flexor digiti minimi pedis" | `bgmu-muscle-innervation` p. 38 prints "M. flexor digiti minimi pedis (сгибатель мизинца стопы)". It has no "короткий" | Keep the Maikop name. BGMU supports the root term. Whether "короткий" belongs to the term has no printed support in BGMU. The page image of Kolesnikov p. 56 was not viewed in this repair. **Gap** |
| 2471 triceps brachii | Трехглавая мышца плеча, cited to Maikop | Kolesnikov p. 52 prints "Трехглавая мышца" without "плеча" (read from the page image) | `bgmu-muscle-innervation` p. 22 prints "(трехглавая мышца" and the Latin "M. triceps brachii" | BGMU p. 22 is a better primary citation than a handout. It does not print "плеча" in the text I read |

All three stay as they are in `muscles.json`. Proposed edits belong to the tool-builder, who also has to change the pinned hash in `scripts/tests/muscles.test.mjs`.

### Puborectalis and pubo-analis (TA2 2406)

Read in three places:

- **Official FIPAT TA2 Part 2** (`vendor-models/ta2-official/part2.txt`, line 4664): row 2406 has Latin "Musculus puboanalis" and, as a second Latin term, "Musculus puborectalis". English: "Pubo-analis muscle; Puboanalis muscle; Puborectalis muscle". So TA2 treats puborectalis as a **synonym** of puboanalis. There is no separate puborectalis row.
- **Kolesnikov p. 51** lists them as **two** rows: A04.5.04.006 "M. puboanalis" (Лобково-заднепроходная мышца) and A04.5.04.007 "M. puborectalis" (Лобково-прямокишечная мышца).
- **`muscles.json`** has both: record `ta2-2406` and the hand-added `added-puborectalis` (research 05 section 2.1).
- **Gray 1918 (p. 424)** describes one levator ani with two parts and has no separate puborectalis entry. **StatPearls** "Anatomy, Abdomen and Pelvis: Levator Ani Muscle" (article-24225) divides the muscle into puborectalis, pubococcygeus and iliococcygeus, and says the three are not entirely discrete. It names a pubo-anal component under the pubococcygeus.

Settled: **the naming**. Both records stay, because TA2 and TA98 disagree and each Russian name is printed. Not settled: **which structure a source means**. Until an anatomist-level source says whether "pubo-analis" and "puborectalis" are the same muscle, an author must check what a source describes and write the fact for only one record. A fact that both records could take stays a gap. This is a source question, not an owner question.

## 2. Russian terms for bones, nerves, arteries and attachments

Facts name other structures. Each name in a fact needs an authority.

`kolesnikov-ta-ru` is the Russian authority for terms (decision 6 of the coordinator). I opened both PDFs (`Terminologia_Anatomica_1.pdf`, 211 pages, and `_2.pdf`, 212 pages) and the page text of part 1. Part 1 is the systematic table: TA98 code, Latin, Russian, English. Part 2 repeats the codes in a different order and I did not use it. PDF page ranges in part 1, found from the TA98 codes printed on the pages:

| Structures | TA98 block | PDF pages in part 1 |
| --- | --- | --- |
| Bones | A02 | 8 to 30 |
| Joints and ligaments | A03 | 31 to 41 |
| Muscles | A04 | 42 to 61 |
| Arteries | A12.2 | 102 to 119 |
| Veins | A12.3 | 119 to 130 |
| Peripheral nerves | A14.2 | 174 to 185 |
| Autonomic nerves | A14.3 | 185 to 189 |

Printed page numbers differ from PDF page numbers by one after about p. 64. Write PDF pages.

Rules for a term in a fact (they go into spec 9):

1. **Locator:** `A02.4.01.001, PDF p. 23` (code and PDF page). The code is the TA98 code.
2. **Where the printed Latin differs** from TA2 (for example "Caput humerale" against TA2 "superficial head"), the term is a different term. Do not carry it over.
3. **Missing term:** no code, or the page does not print it. The author does not translate. The term is a gap and the fact that needs it is a gap. The author asks no one to invent a Russian name.
4. **Wording:** the term is checked in Kolesnikov, the sentence in a Russian regional source (spec 9). The two Russian regional lessons named by the Safety reader (Volgograd State Medical University larynx lesson, p. 11, and a pelvic floor lecture by Karelina and Kim) were **not opened**. They are not registered and not used. If an author opens one, it must be registered first.

Wikipedia may be used to *find* a candidate term. It is never the evidence for it.

## 3. What was opened, and what we may do with each source

### StatPearls (main source)

Opened: the bulk archive `statpearls_NBK430685.tar.gz`, 2,068,996,965 bytes, SHA-256 `ae8a112041ddaba8265fcd16cf4dcf6f4fbfaef779cc4e0e5d709eb3b969166f`, from `https://ftp.ncbi.nlm.nih.gov/pub/litarch/3d/12/statpearls_NBK430685.tar.gz`, downloaded 2026-12-20 (kept outside Git in `vendor-models/anatomy-sources/statpearls/`). I read it as a stream and extracted 24 chapters as XML. The web pages on the NCBI Bookshelf showed a robot check, which I did not get past. The archive is the source I used, not the web pages.

- The archive has 9,654 chapter files (`article-N.nxml`). `N` is the StatPearls article number, **not** the NBK number.
- **Licence, per chapter.** Each file carries its own `<license>`. In the archive: 9,653 chapters say CC BY-NC-ND 4.0; 1 chapter says CC BY 4.0. Text quoted from the chapter I read first (brachialis, article-18501): "This book is distributed under the terms of the Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0) ..., which permits others to distribute the work, provided that the article is not altered or used commercially. You are not required to obtain permission to distribute this article, provided that you credit the author and journal." Copyright line: "Copyright © 2023, StatPearls Publishing LLC".
- **What this lets us do.** Cite a chapter and restate a fact in our own words, with credit. Not: copy a sentence, translate a passage into Russian, adapt a paragraph, or reuse a picture. ND forbids adaptations. A Russian translation of its wording is an adaptation. So the Russian fact must be written from the anatomy, not by translating the English text. The site is non-commercial ([PRODUCT.md](../../PRODUCT.md)). Many StatPearls pictures are Henry Vandyke Carter drawings from Gray's Anatomy, marked "Public Domain, via Wikimedia Commons". Those pictures carry their own licence. Pictures marked "Contributed by" an author are not open.
- Each chapter lists its authors, an update date and sections. Locator: `Brachialis Muscle, article-18501, updated 2023-02-21, Nerves`.

### The other sources

| ID | What was opened | Where | Licence text read | Used for |
| --- | --- | --- | --- | --- |
| `gray-1918` | Gray's Anatomy, 20th ed., 1918, full text (`anatomyofhumanbo1918gray_djvu.txt`, 4,743,022 bytes) | https://archive.org/details/anatomyofhumanbo1918gray | The Archive page states no licence | Historical support. Whole-body fallback |
| `openstax-ap2e` | Chapter 11 sources (GitHub commit `f273762340768a5f50e833c876e40b5a9c565da1`) and three table images | https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction | Repository LICENSE, README and collection file: CC BY-NC-SA 4.0 | Origin, insertion, action for limbs and jaw |
| `bgmu-muscle-innervation` | Trushel and others, Innervation of human skeletal muscles, Minsk: BGMU, 2020, 44 pp. (PDF, SHA-256 in section 6) | The copy at anatomiaomului.usmf.md in `sources.json` | "© УО «Белорусский государственный медицинский университет», 2020", no open licence | Nerve, with Latin, Russian and English names |
| `mkgtu-anatomy-helper` | Maikop textbook, 2016 | `vendor-models/terminology-ru/textbook/` | Page 2: "© Майкоп: МГТУ, 2016", no open licence | Origin, insertion, action; check on Russian wording |
| `kolesnikov-ta-ru` | Both PDFs | `vendor-models/terminology-ru/` | None stated | Russian terms |
| `fipat-ta2` | Official TA2 Part 2, first page | `vendor-models/ta2-official/` | "The individual terms in this terminology are within the public domain." "The unaltered PDF files of this terminology may be freely copied and distributed by users." The registry says CC BY-ND 4.0 | Latin and English terms |
| `ta2-z-anatomy` | `TA2.csv` in Z-Anatomy | `vendor-models/z-anatomy/` | "CC-BY-SA 4.0 (Before 2027)" | Latin and English terms |
| `paragraph-deep-back-muscles` | Web page | See `sources.json` | No open licence shown | One Russian name (TA2 2260). Weak |
| Wikipedia en and ru, Wikidata | Articles at fixed revisions, Wikidata items | https://en.wikipedia.org/, https://ru.wikipedia.org/, https://www.wikidata.org/ | Wikipedia: CC BY-SA 4.0 and GFDL (some imported text is CC BY-SA only and cannot be reused under GFDL). Wikidata: CC0 | **Finding things only. Never evidence. Not registered in `sources.json`** (the first pass registered them; repair 1 removed them so that the validator cannot accept a citation to them) |

### What we may do with each registered source

"Facts" means single facts and terms restated in our own words. The table and `src/data/sources.json` say the same. A "credit" is the citation with the locator, plus the licence line the licence asks for.

| Source | Credit | Licence | Changes or adaptations | Share-alike | Limits by country |
| --- | --- | --- | --- | --- | --- |
| StatPearls | Author, title, "StatPearls Publishing LLC", the licence | CC BY-NC-ND 4.0 (one chapter in the archive: CC BY 4.0, check each chapter) | **No.** Facts in our own words only. No copying, translating or adapting text or pictures | Not applicable | International licence |
| Gray 1918 | Title, edition, printed page | Public domain in the United States (published before 1931) | Yes in the US | No | **Unclear outside the US.** The edition has a named editor. The author's death dates were not looked up. Quote and translate only if the owner accepts the US-only reading |
| OpenStax 2e | The wording the book page gives. Not opened in this repair. **Gap** | CC BY-NC-SA 4.0 | Yes, with credit and non-commercial use | Yes, for adapted text. Facts in our words do not adapt | International licence |
| Wikipedia en and ru | Article, revision, authors via the history page | CC BY-SA 4.0 and GFDL. Some text CC BY-SA only | Yes, with credit | Yes | International licence. Not evidence anyway |
| Wikidata | None required | CC0 | Yes | No | None. Not evidence |
| `fipat-ta2` (individual terms) | Citation | Terms are public domain. The unaltered PDF may be copied. The registry licence is CC BY-ND 4.0 | The PDF: no changes. Single terms: free | No | Unclear. Terms only |
| `ta2-z-anatomy` | Citation and commit | CC BY-SA 4.0 until 2027, then CC BY-NC-SA 4.0 (research 03) | Yes, with credit | Yes | International licence |
| `kolesnikov-ta-ru` | Citation, code and PDF page | No licence shown | Terms only, one at a time | Not stated | Unclear. No bulk use |
| `mkgtu-anatomy-helper` | Citation and PDF page | "© Майкоп: МГТУ, 2016", no open licence | Facts only. No copying | Not stated | Unclear. No bulk use |
| `bgmu-muscle-innervation` | Citation and page | "© БГМУ, 2020", no open licence | Facts only. No copying | Not stated | Unclear. The host copy is another university's |
| `paragraph-deep-back-muscles` | Citation | No open licence shown | Terms only | Not stated | Unclear |

Wikipedia and Wikidata are not in this table because they are not sources of facts. Their licences (CC BY-SA 4.0 and GFDL, some text CC BY-SA only; CC0) matter only if someone copies from them, which is not allowed here.

The site content has no licence chosen yet. It matters only if text from a share-alike source is copied, which the rules forbid. That choice, and the choice of how to credit sources on the site, are licence questions for the owner (decision 0004).

## 4. Independence

Two sources are independent for a claim when they do not trace to the same passage. I read the reference lists, not only the titles.

- **StatPearls chapters cite each other.** For example the deltoid chapter's list is mostly other StatPearls chapters (clavicle, scapula, humerus), as are the pelvic floor, middle ear and rectus femoris chapters. So **two StatPearls chapters are one source** for a claim. The reference lists of the 24 chapters I extracted (the 22 above, plus "Larynx" and "Nasopharynx") do not name Gray 1918, OpenStax or Wikipedia as a reference. In them, "Gray" appears only as an author's surname.
- **Wikipedia incorporates Gray.** The peer reviewer found that English Wikipedia's brachialis revision 1369774255 incorporates Gray p. 444, and popliteus revision 1380881418 incorporates Gray pp. 485 and 486. I did not re-open those revisions. It does not matter now, because Wikipedia is not evidence.
- **A StatPearls chapter and Gray 1918:** the chapters I read do not cite Gray, so they are independent by citation. They are not independent by *tradition*: both repeat the same textbook description in the same words in several cases. The author must still compare the claim, not only the list.
- **OpenStax** is independent of StatPearls by citation. It gives origin, insertion and action only.
- **BGMU and Maikop** are independent of StatPearls. BGMU gives the nerve only. Maikop gives origin, insertion and action in compact tables and has mistakes (below).
- **Peer-reviewed open-access papers.** The peer reviewer named a 2022 open-access dissection study, PMC8763497, as independent for popliteus. I did not open it. An author who uses a paper registers it first.

### Where the coordinator's second-source rule does not fit the sources

- **Nerve and artery have few modern independent second sources.** OpenStax has neither. BGMU has the nerve for the limbs, back and head (no larynx, no pelvic floor). For the **artery**, I found no modern second source at all. Gray 1918 gives arteries in its artery chapters, not under the muscle. The author must then either search Gray's artery pages for the muscle, or accept that most artery facts stay gaps. I expect most artery facts to be gaps until a modern independent source is registered. This is a consequence of the rule, not a defect.
- **StatPearls has no chapter for some muscles.** I found no chapter for stapedius or tensor tympani alone (the middle-ear chapter covers both), no multifidus chapter, and no puborectalis chapter. These are group-level answers or gaps.

## 5. Coverage test: what StatPearls really gives

Muscles: the same nine as the first pass, then one muscle for each body region. Locator: article number, update date, sections read. Cell values: **y** the chapter gives it for this muscle; **g** only for the group or the region (the author must judge whether it is true for this muscle); **n** it does not; **d** it differs from another source (section 6).

### Nine test muscles

| Muscle (chapter, article, updated, authors) | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- |
| Deltoid ("Anatomy, Shoulder and Upper Limb, Deltoid Muscle", 20331, 2024-01-30, Elzanie, Varacallo) | y | y | y | y (thoracoacromial; minor posterior circumflex humeral, profunda brachii) | y |
| Brachialis ("... Brachialis Muscle", 18501, 2023-02-21, Plantz, Bordoni) | y | y | d | y (tributaries of the brachial artery, radial recurrent) | y |
| Flexor digitorum profundus ("... Hand Flexor Digitorum Profundus Muscle", 21818, 2023-11-13, Lung, Burns) | y | y | y (two nerves) | y (anterior interosseous) | y |
| Supraspinatus ("... Arm Supraspinatus Muscle", 29751, 2023-08-28, Jeno, Munjal, Schindler) | y (anterior belly from the fossa, posterior belly from the spine) | y | y (C5 to C6) | y (suprascapular, dorsal scapular) | y |
| Rectus femoris ("Anatomy, Abdomen and Pelvis, Rectus Femoris Muscle", 28274, 2023-11-13, Murdock, Mudreac, Agyeman) | y | y | g (femoral nerve for all four quadriceps heads) | g (lateral femoral circumflex, said of the quadriceps) | y |
| Masseter ("... Head and Neck, Masseter Muscle", 36340, 2023-06-05, Corcoran, Goldman) | y | y | y | y (masseteric) | y |
| Multifidus ("Anatomy, Back, Muscles", 34466, 2023-08-14, Henson, Kadiyala, Edens) | y (group entry) | y | g (deep muscles, dorsal rami of C1 to L5) | g (all back muscles) | n (group wording only) |
| Levator ani and pubococcygeus ("... Levator Ani Muscle", 24225, 2026-10-09, Gowda, Omole, Bordoni) | y (parts described separately) | partly | y (S3, S4, with S2) | g (inferior gluteal, inferior vesical, pudendal) | y |
| Posterior crico-arytenoid ("... Larynx, and Cricoarytenoid", 27492, 2023-08-14, Benner, Sharma, Sharma; also "Larynx Muscles", 17871, and "Larynx", 24061) | n (24061 says only: from the back of the cricoid cartilage to the arytenoids) | n | g (recurrent laryngeal nerve, all intrinsic muscles but cricothyroid) | g (24061: a branch of the superior thyroid artery "may also supply" the muscle) | y (the only abductor) |

### One muscle for each body region

| Region | Muscle (article, updated) | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- | --- |
| Eye | Superior oblique (29709, 2023-08-07) | y | y | y (trochlear) | y (lateral muscular branch of the ophthalmic) | y |
| Face | Orbicularis oculi (26287, 2024-05-25) | partly | y | y (facial: temporal, zygomatic) | g (eyelid arcades) | y |
| Middle ear | Tensor tympani and stapedius ("Middle Ear Anatomy and Physiology", 21403, 2026-06-18) | tensor y, stapedius n | y | y | g | y |
| Tongue | Genioglossus (22195, 2023-06-05) | y | y | d (the chapter also says the vagus is involved) | y (sublingual) | y |
| Soft palate | Palatoglossus (26539, 2023-06-05) | y | y | y (pharyngeal branch of the vagus) | y (lingual, tonsillar branch of the facial) | y |
| Neck | Sternocleidomastoid (32320, 2026-04-06) | y | y | y (accessory nerve; cervical plexus for proprioception) | y (occipital, superior thyroid) | y |
| Pharynx | Stylopharyngeus (29593, 2023-06-05) | y | y | y (glossopharyngeal) | y (pharyngeal branch of the ascending pharyngeal) | y |
| Thorax | Serratus anterior (28922, 2024-09-10) | y | y | y (long thoracic) | y (lateral thoracic, superior thoracic, thoracodorsal) | y |
| Abdominal wall | Rectus abdominis ("Anterolateral Abdominal Wall Muscles", 32105, 2023-07-24) | n | n | g (wall nerves named, not the muscle's) | g | y |
| Pelvic floor | Puborectalis ("Pelvic Floor", 18687, 2026-05-13, and 24225) | y (inferior pubic ramus) | n | g | g | y |
| Lower limb | Popliteus (27434, 2023-06-05) | y | y | d (L5 to S1) | y | y |

Not read in this repair, and so not claimed: the bone-level detail of each origin, the corresponding upper-limb muscles other than the four above, the back muscles other than the group chapter. Palatoglossus also appears in the Gray column below.

### What the other sources give for the same nine

Read in the first pass and corrected here (**y**, **n**, **d**, as above).

**Gray 1918** (printed pages; the text file has no page breaks, so pages come from the running head):

| Muscle | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- |
| Deltoid | y 439-440 | y 440 | y 440 | y 588-589 | y 440 |
| Brachialis | y 444 | y 444 | d 444 | y 592 (brachial artery, muscular branches), 596 (anterior ulnar recurrent) | y 444 |
| Flexor digitorum profundus | y 448-449 | y 449-450 | y 450 | not located | y 450 |
| Supraspinatus | y 440-441 | y 441-442 | y 442 | not located | y 442 |
| Rectus femoris | y 470 | y 470-471 | y 471 | not located | y 471 |
| Masseter | y 385-386 | y 386 | y 387 | y 561 (masseteric artery) | y 387 |
| Multifidus | y 400 | y 400-402 | y 402 | not located | y 402 |
| Levator ani | d 424 | y 424 | d 424 | not located (the artery pages 618 and 620 were not re-read) | y 424 |
| Posterior crico-arytenoid | y 1082 | y 1082 | y 1084 | not located | y 1083 |

"Not located" means I did not find it in the artery chapters in this repair. It does not mean Gray lacks it. The brachialis artery pages (592, 596) and the masseter artery page (561) I read again: p. 592 reads "The muscular branches ... are distributed to the Coracobrachialis, Biceps brachii, and Brachialis", p. 596 says the anterior ulnar recurrent artery "supplies twigs" to the Brachialis and Pronator teres, and p. 561 says of the masseteric artery that it "supplies the muscle". The first pass gave the masseter's origin and insertion as p. 385; the origin and insertion are on pp. 385 to 386 (checked by the auditor and not changed here).

Gray's levator ani is one muscle (p. 424). In Gray, nerve and action are often given once for a group paragraph, so the locator names the paragraph.

**OpenStax 2e.** Origin, insertion and action for the limbs and jaw. No nerve and no artery. Masseter is in the structured "Table 11.4 Muscles of the Lower Jaw" in section 11.3 (`m46484.cnxml`, lines 128 to 156). The flexor digitorum profundus is in "Figure 11.27 Muscles That Move the Wrist, Hands, and Forearm", section 11.5. Deltoid, brachialis and FDP rows are in images 1129, 1130 and 1131 (hashes in section 6). Multifidus, pubococcygeus and the posterior crico-arytenoid: no row. OpenStax gives the brachialis insertion as the coronoid process only, and lists the trapezius among the deltoid origins.

**BGMU manual** (nerve only; page = PDF page = printed page): deltoid and supraspinatus p. 20, brachialis p. 22 (musculocutaneous only), FDP p. 24, rectus femoris p. 32 (quadriceps group), masseter p. 5, multifidus p. 17 (transversospinal group), popliteus p. 35. No pelvic floor and no larynx.

**Maikop textbook** (PDF page): deltoid and supraspinatus 32, brachialis 33, FDP 34, rectus femoris 39, masseter 21, multifidus group 26. No pelvic floor, no larynx. Corrections after the auditor's review: the deltoid origin prints "Clavicula, Acromion, Scapulae", not the spine of the scapula; the multifidus insertion cell is empty; the FDP insertion prints fingers 2 to 4 while its action prints fingers 2 to 5, so it disagrees with itself.

**Wikipedia and Wikidata.** I recorded them in the first pass and no longer count them as evidence. English revisions used: Brachialis 1369774255, Deltoid 1386934281, FDP 1360993083, Supraspinatus 1379905252, Rectus femoris 1378245670, Masseter 1314488567, Multifidus 1349962618, Levator ani 1387362312, Posterior cricoarytenoid 1301177460. The English levator ani infobox lists S2 plus "levator ani nerve (S4)" and "inferior rectal nerve (S3, S4)"; the separate pubococcygeus infobox gives S3 and S4. Russian Wikipedia's "Плечевая мышца" lists a textbook (Sapin 2001, p. 379) in its bibliography and has no inline references. Wikidata item revisions were **not recorded**, so no Wikidata value is pinned. The first pass wrote Q752441, revision 2575073096 as an example; it is not recorded anywhere else.

### What the table shows

- StatPearls gives all five kinds for most single muscles of the limbs, the head and neck, and the thorax. It gives group-level answers for the deep back, the larynx, the abdominal wall and the pelvic floor.
- It is no use for a part of a muscle (a head, a belly) unless the chapter describes that part. Superficial and deep parts of the masseter and the heads of the brachialis are described; the heads of the triceps and of the lateral pterygoid are not in the chapters I read.
- The nerve root numbers differ between sources more than anything else (section 6).

## 6. Where sources disagree, and who won

For each case: what each says, the cause, which account the rule keeps, and why. "Silence" means a source does not mention it. "Contradiction" means two sources give different statements about the same thing. Silence is not a disagreement.

| Case | Account A | Account B | Kind | Handling |
| --- | --- | --- | --- | --- |
| Brachialis, nerve | StatPearls 18501: the musculocutaneous nerve gives most of the supply; the radial nerve supplies the lateral part; the median is a variant | Gray p. 444: the musculocutaneous nerve, plus a branch from the radial. BGMU p. 22: the musculocutaneous nerve only | Branch: radial is in StatPearls and Gray, **silent** in BGMU. The median variant is in StatPearls only | Two assertions. "Musculocutaneous supplies the muscle": agreed, publish. "The radial nerve also supplies it": StatPearls and Gray agree, publish. "A median variant exists": one source, gap |
| Popliteus, nerve root | StatPearls 27434: tibial nerve, L5 to S1 | Gray p. 486: fourth and fifth lumbar and first sacral. BGMU p. 35: nerve only | **Contradiction** on the root: L5 to S1 against L4 to S1. The peer reviewer also found Russian Wikipedia with L4 to S2; I did not re-open it | Root: unresolved, **gap**. "The tibial nerve": agreed, publish |
| Palatoglossus, nerve | StatPearls 26539: pharyngeal branch of the vagus (stated twice: nerves and embryology) | The peer reviewer reported that Gray gives the accessory nerve (p. 1140). I did not re-read Gray's nerve text | Contradiction if the report is right | Gap until a second source is opened. StatPearls is internally consistent on this |
| Genioglossus, nerve | StatPearls 22195: the hypoglossal nerve supplies the muscle | The same chapter also says "the vagus nerve is involved" and lists five means of innervation for the tongue | **Contradiction inside one chapter** | The chapter cannot be the only source for the vagus. Only the hypoglossal nerve is supported. The vagus claim is a gap |
| Deltoid, origin | StatPearls: scapular spine, acromion, clavicle | OpenStax: adds the trapezius. Maikop: clavicle, acromion, scapula. Gray: clavicle, acromion, spine | The OpenStax trapezius is an outlier | Publish the shared three. Leave the OpenStax variant out |
| FDP, insertion | StatPearls: the medial four digits | Maikop: fingers 2 to 4 in insertion, 2 to 5 in action | The Maikop table disagrees with itself | Do not cite Maikop for this claim. Source error |
| Levator ani, nerve | StatPearls 24225: S3 and S4, with S2 and the coccygeal plexus; sometimes the inferior rectal nerve | Gray p. 424: a branch of the fourth sacral nerve, plus a perineal or inferior rectal branch of the pudendal | Roots differ in how many are named. No direct contradiction | "S3 and S4" has support in both. The extra roots are single-source: gap |
| Brachialis, insertion | StatPearls: ulnar tuberosity | OpenStax: coronoid process only. Maikop: tuberosity only. Gray: tuberosity and coronoid process | Parts of one attachment | Two assertions, judged separately |
| Masseter, insertion | StatPearls: angle of the mandible and lower lateral ramus | Gray: ramus and coronoid process. Maikop: masseteric tuberosity | Parts of one attachment | As above |
| Puborectalis | See section 1 | | | |

Causes: age, a table row that merges parts, a copy error, a real difference between textbooks. The rule for what to do is in [decision 0004](../decisions/0004-anatomy-sources.md).

## 7. What was not opened

| Source | Why not |
| --- | --- |
| StatPearls on the NCBI Bookshelf website | Robot check page. Not bypassed. The bulk archive was used instead |
| Bartleby Gray's Anatomy (1918) | HTTP 403 |
| Wikisource Gray's Anatomy | Only the Embryology chapter is transcribed |
| Physiopedia, Radiopaedia | Robot check page ("Just a moment"). Not bypassed |
| Dartmouth "Basic Human Anatomy" | Timed out. Only a search snippet. Not evaluated |
| SamGMU textbook (2022) | The address from a search answered 404 |
| Kalmin, "Миология" (commercial) | Hosted as a full PDF on a site that is not the publisher's |
| Texas Tech muscle tables | Named by the peer reviewer. Not opened. They reserve copyright |
| PMC8763497 (popliteus dissection study) | Named by the peer reviewer. Not opened |
| Volgograd larynx lesson, Karelina and Kim pelvic floor lecture | Named by the Safety reader. Not opened |
| Russian commercial standards (Sapin, Prives, Gaivoronsky, Sinelnikov atlas) | Commercial. Not opened. They are not asked for from the owner, who does not check anatomy |
| FMA, Kenhub, Hands-on Anatomy (UMN) | Not opened |

## 8. Files to keep locally (not in Git)

Keep these outside the repository so a reviewer can open the same file.

| File | URL | SHA-256 |
| --- | --- | --- |
| `statpearls_NBK430685.tar.gz`, 2,068,996,965 bytes | https://ftp.ncbi.nlm.nih.gov/pub/litarch/3d/12/statpearls_NBK430685.tar.gz | `ae8a112041ddaba8265fcd16cf4dcf6f4fbfaef779cc4e0e5d709eb3b969166f` |
| `anatomyofhumanbo1918gray_djvu.txt` (Gray 1918 full text) | https://archive.org/download/anatomyofhumanbo1918gray/anatomyofhumanbo1918gray_djvu.txt | `0a12f47784dfa17b349dd39bdfa0ac24a6876e9e74c481f1e217e36e3ade07a6` |
| BGMU manual (PDF) | the address in `sources.json` | `53782ab452d982e8d52a209d1ce49067c540bf75df105ff52b0337b68574af41` |
| Kolesnikov part 1 and part 2 | `vendor-models/terminology-ru/SAVED.txt` | `4b609072c41f076c88f37d1a9561464d0e1a7b60eb5b97768005556ae20e31b9` (part 1), `f3da47f13046e4f8be65d507cdb268d88e556aab86ec99f9b5e1e7615ca278a3` (part 2) |
| OpenStax `collections/anatomy-and-physiology-2e.collection.xml` at commit f273762 | https://raw.githubusercontent.com/openstax/osbooks-anatomy-physiology/f273762340768a5f50e833c876e40b5a9c565da1/collections/anatomy-and-physiology-2e.collection.xml | `96219d5c80b93b25692ca20fffccb7d2bd8652cca397fc15d31b3e42b36d3a9b` |
| OpenStax table image 1129 (humerus) | same folder, `media/1129_Muscles_that_Moves_the_Humerus.jpg` | `dd37977c8b4211bd87e38b1318067c405febab75c9545bd3ed0bfdee14ee9fa7` |
| OpenStax table image 1130 (forearm) | same folder, `1130_Muscles_that_Move_the_Forearm.jpg` | `2da509a04ab708f4a3c271ef420d7fe44769935164c24f3580a0ad88e6fa2cca` |
| OpenStax table image 1131 (wrist, hand, fingers) | same folder, `1131_Muscles_that_Moves_the_Wrist_Hands_and_Fingers.jpg` | `7ff5ee612e29363c8a8db255aa273ecc590c595394d35d96872fbee0047862b0` |

How to read a StatPearls chapter from the archive: stream the archive, take the member `statpearls_NBK430685/article-N.nxml`, and read the sections `Structure and Function`, `Blood Supply and Lymphatics`, `Nerves`, `Muscles`. The XML has a `<license>` element per chapter and the authors in `contrib-group`. The Gray 1918 PDF (139,273,607 bytes) at https://archive.org/download/anatomyofhumanbo1918gray/anatomyofhumanbo1918gray.pdf was not downloaded.
