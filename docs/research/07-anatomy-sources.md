# 07. Sources for anatomy terms and facts

Issue 9. Opened on 2026-12-20. This is not legal advice. Where a licence is unclear, the text says "unclear".

Short answer:

- **Russian names: solved.** All 242 muscles have a Russian name (section 1).
- **Facts: no single open source gives origin, insertion, nerve, artery and action for the whole body, in either language.** The best open book is Gray's Anatomy, 1918 edition (public domain). It gives four of the five kinds for the whole body, but not the artery. Nothing open in Russian covers the whole body.
- **The chosen plan** is in [decision 0004](../decisions/0004-anatomy-sources.md). Instructions for authors are in [spec 9](../specs/9-anatomy-sources.md).

## 1. Plan for the 86 muscles without a Russian label (acceptance line 2)

The 86 came from Wikidata labels ([research 03](03-3d-model-and-tools.md) section 5). Issue 3 replaced them. Counted in `src/data/muscles.json` on this branch:

| Check | Result |
| --- | --- |
| Records | 242 |
| `names.ru` from `kolesnikov-ta-ru` (Russian Terminologia Anatomica) | 239 |
| `names.ru` from `mkgtu-anatomy-helper` | 2 (TA2 2682, 2471) |
| `names.ru` from `paragraph-deep-back-muscles` | 1 (TA2 2260) |
| `unresolved.json` entries | 0 |

`pnpm check:muscles` passes. So the plan for the 86 is: use the Russian TA list for the 239, and the three exceptions below. Nobody translates a name by hand.

What is still weak, and what I found:

| TA2 | Name now | Weakness | Better source found | Proposal (do not apply in this issue) |
| --- | --- | --- | --- | --- |
| 2260 iliocostalis thoracis | Подвздошно-реберная мышца груди | An online page with no author | Russian Wikipedia, "Подвздошно-рёберная мышца", revision 74152316 (2015-10-27), prints "Подвздошно-рёберная мышца груди (Musculus iliocostalis thoracis)" and cites the Sinelnikov atlas. CC BY-SA 4.0. Opened through the API; the address `https://ru.wikipedia.org/w/index.php?oldid=74152316` was not loaded in a browser | Cite `wikipedia-ru`, locator "Подвздошно-рёберная мышца, oldid 74152316". Still not a textbook. The owner may check the Sinelnikov atlas in a library |
| 2682 flexor digiti minimi brevis (foot) | Короткий сгибатель мизинца стопы | A textbook, but the Russian TA list has a misprint here | Russian Wikipedia, "Короткий сгибатель мизинца стопы", revision 89142691 (2017-11-21), uses exactly this name. The Belarusian manual (`bgmu-muscle-innervation` p. 38) prints "сгибатель мизинца стопы", without "короткий" | Add `wikipedia-ru` oldid 89142691 beside the Maikop textbook |
| 2471 triceps brachii | Трехглавая мышца плеча | A textbook that is a compact handout | `bgmu-muscle-innervation` p. 22 prints "трехглавая мышца плеча" with Latin "M. triceps brachii" | Add `bgmu-muscle-innervation` p. 22 beside the Maikop textbook |

Proposed edits to `muscles.json` are for the tool-builder. The pinned hash in `scripts/tests/muscles.test.mjs` would change, so each edit is checked against its source in the same pull request.

## 2. What was opened

"Opened" means I read the text of the file or page named. SHA-256 is given for each file I downloaded.

| ID | What | Edition or version | Address | Licence text opened | Result |
| --- | --- | --- | --- | --- | --- |
| `gray-1918` | Gray's Anatomy, 20th ed., ed. W. H. Lewis, Lea & Febiger | 1918, BYU scan on the Internet Archive, full text file 4,743,022 bytes | https://archive.org/details/anatomyofhumanbo1918gray | The Archive page states no licence (`licenseurl` and `rights` empty in its metadata) | Complete book. Table of contents lists Brachialis on p. 444 and the text is there |
| `openstax-ap2e` | OpenStax, Anatomy and Physiology 2e, chapter 11 | Text from GitHub commit `f273762340768a5f50e833c876e40b5a9c565da1` (2026-11-18); web book published 2022-04-20 | https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction | Repository LICENSE, README and collection file: CC BY-NC-SA 4.0. The OpenStax API says the same | Muscle tables are images. Read three images and the alt text of the others |
| `wikipedia-en` | English Wikipedia, 9 articles | Revisions in section 4 | https://en.wikipedia.org/ | Wikipedia:Copyrights: CC BY-SA 4.0 and GFDL | Infobox has five fields |
| `wikipedia-ru` | Russian Wikipedia, 8 articles | Revisions in section 4 | https://ru.wikipedia.org/ | Википедия:Авторские_права: CC BY-SA 4.0 and GFDL | Infobox has five fields |
| `wikidata` | Wikidata items for the same muscles | Revisions in section 4 | https://www.wikidata.org/ | Wikidata:Licensing: CC0 | Statements, mostly with no reference |
| `bgmu-muscle-innervation` | Trushel and others, Innervation of human skeletal muscles, Minsk: BGMU, 2020, 44 pp. | 2020 | Copy at https://anatomiaomului.usmf.md/ (see the registered address). SHA-256 `53782ab452d982e8d52a209d1ce49067c540bf75df105ff52b0337b68574af41` | "© УО «Белорусский государственный медицинский университет», 2020", no open licence | Trilingual table of nerves |
| `mkgtu-anatomy-helper` | Maikop textbook, 2016 | Already in `vendor-models/terminology-ru/textbook/` (read only) | See `sources.json` | No open licence stated | Compact tables of origin, insertion, action |
| `kolesnikov-ta-ru` | Russian Terminologia Anatomica | Already registered | See `sources.json` | No open licence stated | Names only. It gives no facts |
| `fipat-ta2` | TA2 official Part 2 | Already registered | See `sources.json` | CC BY-ND 4.0 | Names only |

### Quoted licence text

- OpenStax repository README: "_Anatomy and Physiology 2e_ is available under the Creative Commons Attribution-NonCommercial-ShareAlike License". Collection file: `md:license url="http://creativecommons.org/licenses/by-nc-sa/4.0/"`. A web search snippet said CC BY. I did not open that page; the repository and the API both say NC-SA, so NC-SA is what is recorded.
- Wikipedia: "Most of Wikipedia's text and many of its images are co-licensed under the Creative Commons Attribution-ShareAlike 4.0 International License (CC BY-SA) and the GNU Free Documentation License".
- Wikidata: "All structured data (i.e. the main, Property, Lexeme, and EntitySchema namespaces) is released into the public domain under Creative Commons Zero."
- Gray 1918: no licence on the Archive page. It was published in 1918, so it is public domain in the United States (published before 1931). I read this myself and did not take advice. Unclear: other countries, because this edition was revised by a named editor (W. H. Lewis) and the life-plus-years rule depends on his death date, which I did not look up.

### What we may do with each source

"Facts" means single facts and single terms, restated in our own words. Tables, figures and long wording are separate.

| Source | Cite and restate facts | Quote | Translate | Adapt or copy tables | Note |
| --- | --- | --- | --- | --- | --- |
| Gray 1918 | Yes | Yes | Yes | Yes | Public domain. Old terms and some old facts |
| OpenStax 2e | Yes | Yes, with credit | Yes, with credit | Only under CC BY-NC-SA: credit, non-commercial, and our adapted text would have to be shared under CC BY-NC-SA | Do not copy tables or images. Restating facts keeps share-alike out of our text |
| Wikipedia en and ru | Yes | Yes, with credit | Yes, with credit | Only under CC BY-SA 4.0 (share-alike) | Do not copy text. Cite a fixed revision |
| Wikidata | Yes | Yes | Yes | Yes | CC0. Not a source of truth |
| BGMU manual | Yes (a single nerve per muscle) | Single terms only | No | No | Unclear: reusing the whole table, or a whole region of it, in a systematic way. Link only for that |
| Maikop textbook | Yes | Single terms only | No | No | Same as above. Unclear |
| Kolesnikov list, FIPAT TA2 | Terms only | Single terms | Terms | No | Already recorded in `sources.json` |

The project is free and non-commercial ([PRODUCT.md](../../PRODUCT.md)), so NC terms are allowed. ND does not matter for citing a fact. The site content has no licence chosen yet: if the owner wants to copy any CC BY-SA or CC BY-NC-SA text, they must choose one. This is left to the owner.

## 3. What was not opened

| Source | Why not |
| --- | --- |
| StatPearls on NCBI Bookshelf | The article pages show a reCAPTCHA page ("Checking your browser"). I did not try to get past it. The bulk file (2,068,996,965 bytes at `https://ftp.ncbi.nlm.nih.gov/pub/litarch/3d/12/statpearls_NBK430685.tar.gz`) was too slow (about 130 kB/s) and one earlier attempt dropped. I stopped both. The licence is therefore unchecked. I believe StatPearls is CC BY-NC-ND 4.0, but this is from memory and is not recorded as fact. Articles exist for these tests (found with the NCBI search tool): Brachialis NBK551630, Deltoid NBK537056, FDP NBK526046, Rotator cuff NBK441844, Rectus femoris NBK539897, Masseter NBK539869, Back muscles NBK537074, Levator ani NBK556078, Larynx muscles NBK545231 |
| Bartleby Gray's Anatomy (1918) | HTTP 403 (access refused) |
| Wikisource Gray's Anatomy | Only the Embryology chapter is transcribed. The rest is a scan index "to be proofread" |
| Physiopedia, Radiopaedia | Bot check page ("Just a moment") |
| Dartmouth "Basic Human Anatomy" | Three requests timed out. I only saw a search snippet: copyright returned to the author, use needs permission. Not evaluated |
| SamGMU textbook "Функциональная анатомия скелетных мышц человека" (2022) | The address from a search answered 404 |
| Kalmin, "Миология" (commercial, INFRA-M and SpecLit) | Hosted as a full PDF on a Kyrgyz library site that is not the publisher or the author's university. Not opened, on purpose |
| FMA, Kenhub, Hands-on Anatomy (UMN) | Not opened |
| Russian commercial standards (Sapin, Prives, Gaivoronsky, Sinelnikov atlas) | Commercial. The Sinelnikov atlas, 2nd ed., Moscow, Meditsina, 1996, is cited by Russian Wikipedia. I know the other names from memory. For the owner to check in a library |

## 4. Coverage test

Muscles (all are records in `muscles.json`): upper limb: deltoid 2452, brachialis 2469 (variable nerve), flexor digitorum profundus 2491 (two nerves), supraspinatus 2457. Others: rectus femoris 2614, masseter 2105. Hard: multifidus thoracis 2278 (deep back), pubococcygeus 2405 (pelvic floor), posterior crico-arytenoid 2196 (larynx). Nine in all.

Cell values: **y** yes, **n** no, **d** differs from another source (see section 5). The locator follows. `y*` means the fact is only in the artery chapters of the book, and is found by searching for the artery.

Facts are not recorded here, only whether each source gives them.

### Gray 1918 (printed pages)

| Muscle | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- |
| Deltoid | y 439-440 | y 440 | y 440 | y* 588-589 | y 440 |
| Brachialis | y 444 | y 444 | d 444 | n | y 444 |
| Flexor digitorum profundus | y 448 | y 449 | y 450 | n | y 450 |
| Supraspinatus | y 440 | y 441 | y 442 | y* 582 | y 442 |
| Rectus femoris | y 470 | y 470 | y 471 | n | y 471 |
| Masseter | y 385 | y 385 | y 387 | y* 556, 558 | y 387 |
| Multifidus | y 400 | y 400 | y 402 | n | y 402 |
| Pubococcygeus (in levator ani) | d 424 | y 424 | d 424 | n | y 424 |
| Posterior crico-arytenoid | y 1082 | y 1082 | y 1084 | n | y 1083 |

Notes. Nerve and action are often in one paragraph for a group of muscles ("Nerves" and "Actions" at the end of the group, for example p. 450 for the volar forearm). Gray's levator ani is one muscle with an iliococcygeal and a pubococcygeal part (p. 424); TA2 has puborectalis as a separate muscle. "n" under artery means not found in a quick pass of the artery chapters; I did not search them fully.

### OpenStax 2e (chapter 11 section and table)

| Muscle | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- |
| Deltoid | d 11.5 "Muscles That Move the Humerus" | y same | n | n | y same |
| Brachialis | y 11.5 "Muscles That Move the Forearm" | d same | n | n | y same |
| Flexor digitorum profundus | y 11.5 "Muscles That Move the Wrist, Hand, and Fingers" | y same | n | n | y same |
| Supraspinatus | y 11.5 "Muscles That Move the Humerus" | y same | n | n | y same |
| Rectus femoris | y 11.6 "Thigh Muscles That Move the Femur, Tibia, and Fibula" (alt text) | y 11.6 text on the quadriceps tendon | n | n | y 11.6 |
| Masseter | y 11.3 "Muscles That Move the Lower Jaw" (alt text) | y same | n | n | y same |
| Multifidus | n | n | n | n | y 11.3 text, lumbar part only |
| Pubococcygeus | y 11.4 "Muscles of the Perineum Common to All Humans" (alt text; shared with iliococcygeus) | n | n | n | y same |
| Posterior crico-arytenoid | n | n | n | n | n |

The tables are images; alt text gives some rows. A learner who opens the page sees the image, so cite the table title.

### English Wikipedia (infobox, fixed revision)

| Muscle (revision) | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- |
| Deltoid muscle (1386934281) | y | y | y | y | y |
| Brachialis muscle (1369774255) | y | y | y | y | y |
| Flexor digitorum profundus muscle (1360993083) | y | y | y | d | y |
| Supraspinatus muscle (1379905252) | y | y | y | y | y |
| Rectus femoris muscle (1378245670) | y | y | y | y | y |
| Masseter muscle (1314488567) | y | y | y | y | y |
| Multifidus muscle (1349962618) | y | y | y | n (blank) | y |
| Levator ani (1387362312), whole muscle | y | y | d | y | y |
| Posterior cricoarytenoid muscle (1301177460) | y | y | y | n (no field) | y |

### Russian Wikipedia (infobox, fixed revision)

| Muscle (revision) | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- |
| Дельтовидная мышца (149848548) | y | y | d | y | y |
| Плечевая мышца (151331374) | y | d | d | y | y |
| Глубокий сгибатель пальцев (108665374) | y | y | d | d | y |
| Надостная мышца (117785527) | y | y | y | y | y |
| Четырёхглавая мышца бедра (152522270), section "Прямая мышца бедра" | y | y | y | y | y |
| Жевательная мышца (156352230) | y | y | y | y | y |
| Многораздельные мышцы (62775593), whole group | y | y | y | y | y |
| Лобково-копчиковая мышца (155890786) | d | y | n (empty section) | n (empty section) | y |
| Posterior crico-arytenoid | n (no article found) | n | n | n | n |

Most Russian infobox entries have no reference. "Плечевая мышца" has none at all.

### Wikidata (item and count of statements; values are item links)

| Muscle (item) | Origin | Insertion | Nerve | Artery | Action |
| --- | --- | --- | --- | --- | --- |
| Deltoid (Q130243) | y 3 | y 1 | y 3 | y 3 | y 1 |
| Brachialis (Q752441) | y 5 | y 1 | y 2 | y 3 | y 1 |
| FDP (Q840592) | y 5 | y 4 | y 2 | n | y 2 |
| Supraspinatus (Q74959) | y 1 | y 1 | y 1 | n | y 1 |
| Rectus femoris (Q1633822) | y 3 | y 2 | y 1 | n | y 2 |
| Masseter (Q725408) | n | n | y 1 | y 1 | n |
| Multifidus thoracis (Q66514828) | n | n | n | n | n |
| Pubococcygeus (Q1084757) | n | n | n | n | n |
| Posterior cricoarytenoid (Q379007) | y 1 | y 1 | y 1 | n | n |

Brachialis and deltoid items have references on only some statements (a "stated in" item, or an import from Russian Wikipedia revision 92781104). That makes Wikidata partly a copy of Wikipedia. It is a pointer, not a source.

### Belarusian manual `bgmu-muscle-innervation` (nerve only; page = PDF page = printed page)

| Muscle | Nerve | Locator |
| --- | --- | --- |
| Deltoid | y | p. 20 |
| Brachialis | d | p. 22 |
| FDP | y | p. 24 |
| Supraspinatus | y | p. 20 |
| Rectus femoris | y (quadriceps group) | p. 32 |
| Masseter | y | p. 5 |
| Multifidus | y (transversospinal group) | p. 17 |
| Pubococcygeus | n | none; no pelvic floor |
| Posterior crico-arytenoid | n | none; no larynx |

Origin, insertion, artery and action: n for all.

### Maikop textbook `mkgtu-anatomy-helper` (origin, insertion, action; PDF page)

| Muscle | Origin | Insertion | Nerve | Artery | Action | Locator |
| --- | --- | --- | --- | --- | --- | --- |
| Deltoid | y | y | n | n | y | PDF p. 32 |
| Brachialis | y | d | n | n | y | PDF p. 33 |
| FDP | y | d | n | n | y | PDF p. 34 |
| Supraspinatus | y | y | n | n | y | PDF p. 32 |
| Rectus femoris | y | y (quadriceps group) | n | n | y | PDF p. 39 |
| Masseter | y | y | n | n | y | PDF p. 21 |
| Multifidus | y (transversospinal group) | y (group) | n | n | y (group) | PDF p. 26 |
| Pubococcygeus | n | n | n | n | n | none |
| Posterior crico-arytenoid | n | n | n | n | n | none |

### What the table shows

- Gray 1918 answers 4 kinds for 9 of 9 muscles. It is the only source that covers the larynx and the pelvic floor in a book.
- OpenStax gives origin, insertion and action for the limbs and jaw, but not nerve or artery, and it lacks the deep back in detail and the larynx.
- No open book gives the artery. Gray gives it only on the artery side. Wikipedia gives it for 7 of 9 but with few references.
- The Russian books I could open (BGMU, Maikop) cover limbs, back and head. None covers the larynx or the pelvic floor. Russian Wikipedia is the only open Russian source for the pubococcygeus, and its nerve and artery sections are empty.

## 5. Where sources disagree

| Case | What differs |
| --- | --- |
| Brachialis, nerve | Gray, English Wikipedia and Wikidata give the musculocutaneous nerve plus a radial branch. Russian Wikipedia and the BGMU manual give the musculocutaneous nerve only |
| Brachialis, insertion | Gray and both Wikipedias give the ulnar tuberosity and the coronoid process. OpenStax gives the coronoid process only. The Maikop textbook gives the tuberosity only |
| Deltoid, origin | OpenStax lists the trapezius as an origin along with clavicle, acromion and spine. Gray, Wikipedia and the Maikop textbook list clavicle, acromion and spine |
| Deltoid, nerve | Gray gives C5 and C6 through the axillary nerve. Russian Wikipedia gives the axillary nerve with "C5 to Th1" |
| FDP, insertion | Gray, OpenStax and the Wikipedias give the fingers 2 to 5. The Maikop textbook prints fingers 2 to 4 for the insertion and 2 to 5 for the action, so it disagrees with itself |
| FDP, nerve segments | Gray: C8 and T1. Russian Wikipedia: C6 to T1 |
| FDP, artery | English Wikipedia: anterior interosseous. Russian Wikipedia: ulnar |
| Levator ani, nerve | Gray: a branch of the fourth sacral nerve and a perineal or inferior rectal branch of the pudendal. English Wikipedia: S2, cited to a textbook |
| Pubococcygeus, origin | Gray: back of the pubis and the obturator fascia. Russian Wikipedia: the tendinous arch of the levator ani on the obturator membrane and the pubic rami |
| Masseter, insertion | Gray and English Wikipedia give the ramus and the coronoid process. The Maikop textbook gives only the masseteric tuberosity |

Causes: age (1918), a table row that merges parts, a copy error, or a real difference between textbooks. Authors cannot tell which. The rule for what to do is in [decision 0004](../decisions/0004-anatomy-sources.md).

Two more weaknesses of the sources:

- The Russian Wikipedia article "Плечевая мышца" prints the nerve as "n. muscolocutaneus" (a misspelling) and has no references.
- The Russian "Прямая мышца бедра" redirects to the quadriceps article.

## 6. Files to keep locally (not in Git)

Keep these outside the repository, so a reviewer can open the same file.

| File | URL | SHA-256 |
| --- | --- | --- |
| `anatomyofhumanbo1918gray_djvu.txt` (Gray 1918 full text) | https://archive.org/download/anatomyofhumanbo1918gray/anatomyofhumanbo1918gray_djvu.txt | `0a12f47784dfa17b349dd39bdfa0ac24a6876e9e74c481f1e217e36e3ade07a6` |
| BGMU manual (PDF) | the address in `sources.json` | `53782ab452d982e8d52a209d1ce49067c540bf75df105ff52b0337b68574af41` |
| OpenStax `collections/anatomy-and-physiology-2e.collection.xml` at commit f273762 | https://raw.githubusercontent.com/openstax/osbooks-anatomy-physiology/f273762340768a5f50e833c876e40b5a9c565da1/collections/anatomy-and-physiology-2e.collection.xml | `96219d5c80b93b25692ca20fffccb7d2bd8652cca397fc15d31b3e42b36d3a9b` |
| OpenStax table image 1129, muscles that move the humerus (`media/1129_Muscles_that_Moves_the_Humerus.jpg`) | https://raw.githubusercontent.com/openstax/osbooks-anatomy-physiology/f273762340768a5f50e833c876e40b5a9c565da1/media/1129_Muscles_that_Moves_the_Humerus.jpg | `dd37977c8b4211bd87e38b1318067c405febab75c9545bd3ed0bfdee14ee9fa7` |
| OpenStax table image 1130, muscles that move the forearm | same folder, `1130_Muscles_that_Move_the_Forearm.jpg` | `2da509a04ab708f4a3c271ef420d7fe44769935164c24f3580a0ad88e6fa2cca` |
| OpenStax table image 1131, wrist, hand and fingers | same folder, `1131_Muscles_that_Moves_the_Wrist_Hands_and_Fingers.jpg` | `7ff5ee612e29363c8a8db255aa273ecc590c595394d35d96872fbee0047862b0` |

The Maikop textbook and the Kolesnikov files stay where `vendor-models/terminology-ru/SAVED.txt` records them.

Wikipedia and Wikidata pages are not downloaded as files. They are opened by revision number, which is the stable address.

Gray 1918 PDF (139,273,607 bytes) at https://archive.org/download/anatomyofhumanbo1918gray/anatomyofhumanbo1918gray.pdf was not downloaded. A reviewer who wants page images should download it and record the hash.
