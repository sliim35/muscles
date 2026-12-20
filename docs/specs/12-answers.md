# Fair answers (issue 12)

A typed answer counts in Russian, English or Latin, with case, ё/е, punctuation and one small typo forgiven, and it never turns one muscle into another. The checker is a set of pure functions in `src/lib/answers/`. It has no screen, no server and no saved state. Voice input, the screens and the review schedule (issue 11) are out of scope.

## Where it lives

| File | Content |
| --- | --- |
| `src/lib/answers/fold.ts` | Turns typed text into plain tokens: case, ё/е, marks, dashes, quotes, full stops, brackets, spaces, look-alike letters |
| `src/lib/answers/index.ts` | `buildIndex(muscles)`: every accepted form of every muscle, built once |
| `src/lib/answers/edit.ts` | One-letter edit test and the word neighbours of a typed word |
| `src/lib/answers/check.ts` | `identify(index, text)`, `checkAnswer(index, askedId, text)` and `gradeOf(result)` |
| `src/lib/answers/answers.test.ts` | Unit tests of the main functions, on small invented records |
| `src/lib/answers/exhaustive.test.ts` | Tests over the real 242 records |

No new dependency. The code takes the records as an argument, so the page, a test and a script all feed it the same data. Nothing in it is shown to a learner: results hold codes, and a screen turns them into words from `src/locales/`.

## Accepted forms

Every record gives these forms, each tagged with a language and with `main` or `synonym`.

| Form | Language | Tag |
| --- | --- | --- |
| `names.la.text` (TA2) | la | main |
| `names.en.text` (TA2) | en | main |
| `names.ru.text` (Russian TA98 list) | ru | main |
| each part of `names.ru.printedLatin`, split at `;` (the older TA98 Latin form) | la | synonym |
| each entry of `names.ru.alt` | ru | synonym |

That is the whole list of synonyms. Each one is a listed form of a record, and the record cites the source that was opened: the TA98 Latin form and the alternatives sit beside the Russian name and share its source, which is `kolesnikov-ta-ru` for all records except three. 2260 (iliocostalis thoracis) cites `paragraph-deep-back-muscles`, and 2471 (triceps brachii) and 2682 (flexor digiti minimi of the foot) cite `mkgtu-anatomy-helper`; their Russian name, printed Latin form and the note that explains the choice come from that source (see `3-muscle-data.md`). Nothing else is a synonym today; see "Gaps".

A form is matched after these steps, in this order. A form and a typed answer go through the same steps, so a rule never applies to only one side.

1. Unicode composed form. `и` + U+0306 becomes `й`. `ё` becomes `е`. All other combining marks are dropped.
2. Lower case.
3. All dashes (hyphen, non-breaking hyphen, en and em dash, minus) are one hyphen. Apostrophes and backticks are dropped. Full stops, commas, semicolons, slashes and any other punctuation, and every kind of space (including no-break spaces) are a word break. So is U+200B, the zero-width space. The other invisible marks that pasted text holds are not there: the soft hyphen U+00AD, the joiners U+200C and U+200D, the word joiner U+2060 and the byte order mark U+FEFF are removed and do not break a word, because in pasted text they sit inside words ("del\u00adtoideus" is "deltoideus"). Letters and digits stay.
4. Brackets. Only the recorded forms have optional brackets. A recorded name with brackets is matched twice: with the brackets taken off and the text kept ("sternalis", "cremaster male"), and with the bracketed text left out when something remains ("cremaster"). The two names that are wholly in brackets, "(Musculus sternalis)" and "(Psoas minor)", give the text inside. In a typed answer a bracket is a word break and every word inside it is kept, so a bracketed word can never be thrown away: "Extensor digitorum (longu)" is read as "extensor digitorum longu", and "Biceps brachii (biceps femoris)" names nothing.
5. Hyphens. A recorded name is matched with each hyphen as a word break and as nothing ("pubo-analis", "pubo analis", "puboanalis"). A typed answer has at most two readings: every hyphen as a break, and every hyphen as nothing. The readings are counted before they are built: a typed answer of more than 12 words, or of more than 200 characters, has none, so no input can grow the work beyond two readings of at most 12 words. The text is prepared once per answer.
6. Words that may be left out, because they only say "muscle": `musculus`, `musculi`, `m`, `mm` (the full stops of "M." and "Mm." are already word breaks), `muscle`, `muscles`, `мышца`, `мышцы`. They are removed from forms and from the typed text alike, so a learner may add any of them or none. This is done on every form, in every language. Where the remainder is the same text for two muscles, the answer is a shared name (see "Ambiguities").
7. Look-alike letters. Latin and Cyrillic letters that look alike are one letter: a/а, c/с, e/е, o/о, p/р, x/х, y/у, and k/к, m/м, t/т, h/н, b/в (the pairs that are alike in capitals). So "cгибатель" typed with a Latin c is accepted, and so is a Cyrillic "а" in a Latin word. The word keeps its own script otherwise, so a Russian and a Latin name can only meet if every letter is a look-alike; the exhaustive test finds no such pair.

A form that has no letter left after these steps is dropped.

Word order. The same words in another order are accepted when, as a set of words, they name one muscle ("digitorum flexor superficialis"), or name exactly the muscles that one listed form names together (the shared names). Otherwise the answer is not accepted for that order. The exact order of a listed form is always tried first. There is no case today where a set of words names two muscles without also being a listed shared name; a test asserts it, and the code handles it anyway (`order-fits-several`).

## Results

`identify(index, text)` finds which muscles a text names, with no asked muscle. `checkAnswer(index, askedId, text)` compares that with the asked muscle and returns one of:

| `kind` | Fields | Meaning |
| --- | --- | --- |
| `right` | `how`: `main`, `synonym` or `typo`; `lang`: `ru`, `la` or `en`; `langs`: all languages that matched; `reordered`: boolean | The text names the asked muscle and no other |
| `nearly` | `reason`; `ids`: the muscles it may mean; `how`, `lang` as above where known | The text is on the way to the asked muscle but cannot be told from others, or is part of its name |
| `other` | `ids`: the muscle or muscles it names; `how`, `lang` | The text names a different muscle, so feedback can show both |
| `unrecognised` | `text`: as typed | Nothing matches |

`how` is `main` when any matching form of the asked muscle is a main name, otherwise `synonym`, and `typo` when a typo had to be forgiven. `lang` is the first of `langs` in the order Russian, Latin, English. A name such as "Masseter" is both Latin and English, so `langs` lists both.

`reordered` is true when the words had to be put in another order, with or without a typo; `how: "typo"` and `reordered: true` can both hold ("Digitorum flexro superficialis").

Reasons of `nearly`:

| `reason` | When |
| --- | --- |
| `shared-name` | The text exactly names the asked muscle and at least one other (the hand and foot cases). Also when this holds only after a typo or a change of order |
| `typo-fits-several` | After one letter is repaired, the complete answer fits at least two different muscles, and the asked muscle is one of them. Nothing is guessed. `ids` always has at least two entries |
| `order-fits-several` | The words in another order name several muscles |
| `part-of-name` | The text holds some of the words of the asked name, and no other muscle has all those words |
| `part-fits-several` | The same, but other muscles have those words too ("biceps", "двуглавая") |

A part counts when it has two or more words, or one word of four letters or more that appears in the names of at most four muscles. So "biceps" (two muscles), "двуглавая" and "latissimus" are parts, and "longus", "major", "rectus" or "digitorum" alone are not. The number of `ids` always agrees with the reason: one for `part-of-name`, at least two for every other reason of `nearly`; a test asserts it over every result it makes. A part is checked only when nothing else matched, and only for the asked muscle: a part that fits other muscles but not the asked one is `unrecognised`.

"I don't know" never reaches the checker.

### Mapping to grades of issue 11

`gradeOf(result)` returns one of the four grades of `docs/specs/11-review-schedule.md`:

| Result | Grade |
| --- | --- |
| `right` (any `how`) | `right` |
| `nearly` (any reason) | `nearly` |
| `other` | `wrong` |
| `unrecognised` | `wrong` |
| "I don't know" button | `unknown`, set by the screen, never by the checker |

Decisions and reasons:

- A forgiven typo is `right`. A learner who misses a key on a phone knows the muscle, and the rules below guarantee that nothing else was meant. The screen can still show the correct spelling, because `how` is `typo`.
- A shared name is `nearly`. The text is the official name, but it does not say if the learner means the hand or the foot. The record says nothing more for the Russian name, and a learner who typed only that has not shown the part that tells them apart. `nearly` keeps the item from being counted as a lapse. A screen may ask "hand or foot?" after it. It is never `other`: the asked muscle is one of the muscles named.
- A part of a name ("biceps") is `nearly`, because it is a start and is not wrong; it is not `right`, because it does not name the muscle.

## Typos

One wrong, missing, extra or swapped letter in the whole answer is forgiven, only when all of these hold:

1. The text is not an exact match and not a match in another word order. Exact always wins.
2. Exactly one word of the text is not a word of the vocabulary. The vocabulary is every word of every accepted form of the 242 muscles, in all three languages. Every other word is a vocabulary word and is left alone. A word that is already in the vocabulary is never repaired, so "adductor" is never read as "abductor", "brevis" is never read as "longus", and "foot" in "Lumbrical muscles of foot" stays foot.
3. Every one-letter repair of that word (a vocabulary word one deleted, added, changed or swapped letter away) is put into the complete answer, and the answer is looked up exactly and in another word order. Repairs that give no muscle are ignored. If what is left reaches one muscle, the answer is a typo of that muscle (`right`, or `nearly` / `shared-name` when that one name is shared by a hand and a foot muscle). If it reaches two different muscles, nothing is guessed: `nearly` / `typo-fits-several` when the asked muscle is one of them, otherwise `unrecognised`. So "buccnator" (two spellings of one muscle) is right, and "teres mijor" (major and minor) is not.
4. The typed answer and the repaired answer each have at least six letters, spaces not counted. This is the only length rule. It keeps a very short answer from becoming right by accident, and it means that "Мышца смеха" (risorius, the one listed form with five letters) is never reached by a slip: "смех" is refused, "ccмеха" is refused, and only the exact form is right. Everything else is repaired whatever the length of the word: "foot" typed "fooot", "шеи" typed "шеии", "oris" typed "ori".
5. The same repaired text gets the word-order rule, so "Digitorum flexro superficialis" is right, with `how: "typo"` and `reordered: true`.

What stays refused, and why: two letters wrong in one word, one letter wrong in each of two words (the answer may not be tied to one repair), a missing or extra space (a space is not a letter), a repair of a word that is already a word (it may be what the learner meant), any repair of an answer under six letters, and every repair that reaches two muscles.

A typo inside one of the words `musculus`, `muscle` or `мышца` (five letters or more) counts as the one typo and the word is dropped.

The words that tell muscles apart are not a hand-made list. At build time the index finds every word that is the only difference between two accepted forms (same words except one, or the words of one form plus one more): longus and brevis, major and minor, superior and inferior, internus and externus, abductor and adductor, flexor and extensor, manus and pedis, первый and второй, and so on. They are `index.discriminators`. Rule 2 already stops a typo from crossing a pair at one-letter distance, and rule 3 stops it from crossing a pair at two. The test over the data repeats this from the outside, for all pairs of the vocabulary that are at most two edits apart, so a change in the data that breaks it fails the test.

## Ambiguities in the data

Found by building the index and listing every text that names more than one muscle, in every word order. There are six such texts, which are four pairs of muscles, always one in the hand and one in the foot. A shared name makes `nearly` when the asked muscle is one of the pair and `other` (with both ids) when it is not.

| Text, after the steps above | Muscles | Where the clash comes from |
| --- | --- | --- |
| червеобразные (Червеобразные мышцы) | 2532 hand, 2685 foot | Russian names |
| тыльные межкостные (Тыльные межкостные мышцы) | 2533 hand, 2686 foot | Russian names |
| lumbricales (M. lumbricales, Mm. lumbricales) | 2532, 2685 | printedLatin; TA2 says "manus" and "pedis" |
| interossei dorsales | 2533, 2686 | printedLatin |
| abductor digiti minimi | 2529 hand, 2679 foot | printedLatin; the TA2 names and the Russian names tell them apart |
| flexor digiti minimi brevis | 2530 hand, 2682 foot | printedLatin; the Russian names tell them apart |

The last two are not named in the issue; they come from the TA98 Latin form, which has no "manus" or "pedis". They clash only in Latin, and only in the printedLatin synonym. The two Russian names of the issue clash in the main Russian name. These clashes exist only because the same words are printed for the hand and the foot; they do not depend on dropping "M." or "muscle", so the TA2 names "Musculi lumbricales manus" and "pedis" never clash, while "Mm. lumbricales" does with or without the prefix.

No other pair of muscles shares any form, in any language and any word order, also after "Musculus", "M.", "muscle" and "мышца" are dropped, with brackets taken off, with every hyphen reading, and with look-alike letters folded. The exhaustive test asserts this list, so a new clash in the data fails it.

Other places where a short text fits several muscles, none of them exact: single words that appear in many names ("rectus", "digiti") are not parts at all, and words in few names ("biceps") give `part-fits-several`.

Words one edit apart in the vocabulary, where a typo of one is a real word and so is never repaired (20 pairs): abductor and adductor, laterales and lateralis, mediales and medialis, palmares and palmaris, plantae and plantar, plantares and plantaris, magnus and manus, thoracic and thoracis, diaphragm and diaphragma, urethrae and urethral, linguae and lingual; and four pairs that are two spellings of one word: bucinator (the main spelling in the records, and in TA2 row 2086) and buccinator (the TA98 form, in printedLatin), and thyreo- and thyro- in sternothyroideus, thyrohyoideus, cricothyroideus and thyroarytenoideus. Only one of the pairs gives two different muscles with the same other words: abductor hallucis (2672) and adductor hallucis (2676). The test exercises it in both directions, so the answers "adductor hallucis" for 2672 and "abductor hallucis" for 2676 are wrong.

## Index size and speed

Measured on the 242 records with Node 24; the same code runs in a browser.

| What | Value |
| --- | --- |
| Forms read from the records | 986 (242 x 3 main names, 242 TA98 forms plus 16 second forms, 2 alt) |
| Keys in the index (distinct word lists, after all readings) | 645 |
| Words in the vocabulary | 505 |
| The two tables that matter (`exact` and the word list) as JSON | 67,767 bytes UTF-8 |
| All public tables of the index (exact, sorted, words, derived words, postings) as JSON | 199,254 bytes UTF-8 |
| Memory held by the index | about 1.5 MB |
| Time to build it, once | about 10 ms |
| Code, minified | 7.4 KB, 3.1 KB gzipped |
| Time per answer | about 4 to 6 microseconds on average; the slowest answers in a run of 16,000 took 0.2 ms |
| Worst input within 200 characters | at most two readings, 0.05 to 0.15 ms (see "Tests") |

It is built at page load from the records the page already has. No server and no saved copy.

## Tests

`answers.test.ts` shows each rule on invented records (33 tests). `exhaustive.test.ts` runs on the real records (17 tests, 3 to 4 seconds in all). Its expected forms are read straight from the raw records (`names.la`, `names.en`, `names.ru`, each part of `printedLatin`, `alt`), not through the code under test, and every grade comes from `checkAnswer` and `gradeOf`:

- the raw records give 986 forms, and the test counts them (12 of them are the shared texts);
- every one of the 986 forms is compared with every one of the 242 asked muscles, 238,612 comparisons: right for its own muscle, `nearly` only for the shared texts asked for either muscle of the pair (24 cases, always `shared-name` with both ids), `wrong` for every other muscle, which the answer names with the right ids;
- synonyms keep their source: "M. peroneus longus" is `synonym` for 2652, "копчиковая мышца" and "добавочный сгибатель" are `synonym`, "Bucinator" is `main` and "M. buccinator" is `synonym`;
- 10,895 spellings of every form (case, ё, и + breve, dashes, no-break and zero-width spaces, tabs, full stops, "Musculus" or "M." or "muscle" added or left out, look-alike letters of the other script) are right;
- 220,321 one-letter slips (every deletion, doubled letter, substitution by a neighbouring key on QWERTY and ЙЦУКЕН, and swap of neighbours), of every form with and without "Musculus": none names a muscle the form does not name (zero crossings is an assertion), and every result has ids that agree with its reason. 218,525 are forgiven. Repairs are asserted for each of 20 groups, language by source by kind of slip (ru, la and en main names, printedLatin, alt, each for deletion, doubling, substitution and swap): at least 90% of the slips of a word of six letters or more are repaired in each group, and in fact 99.5% or more;
- every form with each of its words in brackets, 8,637 answers, in all three languages and asked for three different muscles, answers like the unbracketed form (kind, reason, ids, how);
- the reviewer's examples: "Extensor digitorum (longu)" and "(longus)" are wrong for 2500 and right for 2645, and "Biceps brachii (biceps femoris)" is wrong for 2464;
- invisible characters, both ways;
- adversarial input: 13 inputs within 200 characters, among them 50 hyphenated tokens, 100 brackets, 200 hyphens, 18 words and hyphenated Russian words: at most two readings each, at most 0.15 ms;
- very short answers (1,858 of them: every word of five letters or fewer, every slip of it, every single letter) are never repaired;
- short words inside a longer answer are repaired ("Lumbrical muscles of hadn", "of fooot", "Длинная мышца шеии"), a word that is already a word is not;
- repaired words get the word-order rule;
- both directions of every exact one-letter pair of words (20 pairs; one gives two different muscles in the same context, abductor and adductor hallucis, which makes two texts and four comparisons in both directions): each name is wrong for the other muscle and right or nearly for its own;
- 270 ordered pairs of vocabulary words at most two edits apart, of which 210 reached a muscle in the same context: for each such text, every halfway word is never right for the first muscle and never right for the second (the 270 is the number enumerated, the 210 the checks that ran);
- the words that tell muscles apart are derived (239 of them), among them the 18 Latin and ten Russian ones named in the issue's list as far as they exist in the names ("первый" and "второй" do not);
- parts of names, and the time per answer.

Each rule was also checked to fail: with the one-candidate rule, the known-word rule, the length rule, the order rule or the typo repair for Cyrillic words taken out, with the three peroneus synonyms taken out, or with "adductor hallucis" accepted for 2672, the tests fail.

## Gaps

- Common words with no source in the records are not accepted: "бицепс", "biceps" alone as a full answer (it only gives `part-fits-several`), "трицепс", "квадрицепс", "дельта", "lats" and the like. A list needs a source someone opened.
- The official TA2 Part 2 prints synonyms (a second Latin column, and English variants with American spelling). Its table is CC BY-ND 4.0 and may not be copied. If a list is wanted, it should be a JSON file of `{ muscleId, text, lang, source: { source: "fipat-ta2", locator: "<row>" } }`: single terms only, each typed by a person who opened that row, reviewed by a model of another family. A TA2 synonym that names another of our muscles must not be added to the muscle it is listed under. TA2 gives "Musculus puborectalis" as a synonym of pubo-analis (2406), and we have both as separate records (`added-puborectalis` holds "Musculus puborectalis"). Adding it to 2406 would make that answer right for both, so it would have to be a shared name (`nearly`), or be left out; the owner chooses. Today "Musculus puborectalis" is right only for `added-puborectalis`.
- British and American spellings. The records hold one English spelling, and TA2's second spelling column was not copied. A search of the official text's muscle chapter for -oe-, -ae- and -ise/-ize spellings found only rows that are not among our 242 (the oesophageal hiatus and its ligaments); the same chapter prints "Pubo-analis" and "Puboanalis", which the hyphen rule accepts. The Latin spellings "thyreo-" and "thyro-" are accepted where a record holds both (`names.la` and `printedLatin`).
- Russian case endings and word order variants that no source lists ("кисти", "стопы" added to the shared Russian names) are not accepted.
