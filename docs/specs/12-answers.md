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

That is the whole list of synonyms. Each one is a listed form of a record with a source (`kolesnikov-ta-ru` or TA2), so each has a source someone opened. Nothing else is a synonym today; see "Gaps".

A form is matched after these steps, in this order. A form and a typed answer go through the same steps, so a rule never applies to only one side.

1. Unicode composed form. `и` + U+0306 becomes `й`. `ё` becomes `е`. All other combining marks are dropped.
2. Lower case.
3. All dashes (hyphen, non-breaking hyphen, en and em dash, minus) are one hyphen. Apostrophes and backticks are dropped. Full stops, commas, semicolons, slashes and any other punctuation, and every kind of space (including no-break and zero-width), are a word break. Letters and digits stay.
4. Brackets. A name is matched twice when it has brackets: with the brackets taken off and the text kept ("sternalis", "cremaster male"), and with the bracketed text left out when something remains ("cremaster"). The two names that are wholly in brackets, "(Musculus sternalis)" and "(Psoas minor)", give the text inside.
5. Hyphens. A hyphenated name is matched with each hyphen as a word break and as nothing ("pubo-analis", "pubo analis", "puboanalis"). The typed answer is treated the same way.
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

Reasons of `nearly`:

| `reason` | When |
| --- | --- |
| `shared-name` | The text exactly names the asked muscle and at least one other (the hand and foot cases). Also when this holds only after a typo or a change of order |
| `typo-fits-several` | One changed letter would reach more than one word, and so more than one muscle, and the asked muscle is one of them. Nothing is guessed |
| `order-fits-several` | The words in another order name several muscles |
| `part-of-name` | The text holds some of the words of the asked name, and no other muscle has all those words |
| `part-fits-several` | The same, but other muscles have those words too ("biceps", "rectus") |

A part counts when it has two or more words, or one word of four letters or more that appears in the names of at most four muscles. So "biceps" (two muscles), "двуглавая" and "latissimus" are parts, and "longus", "major", "rectus" or "digitorum" alone are not. A part is checked only when nothing else matched, and only for the asked muscle: a part that fits other muscles but not the asked one is `unrecognised`.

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
2. Exactly one word of the text is not a word of the vocabulary. The vocabulary is every word of every accepted form of the 242 muscles, in all three languages. Every other word of the text is a vocabulary word and is left alone. A real word is never changed into another real word, so "adductor" is never read as "abductor" and "brevis" is never read as "longus".
3. That word has exactly one neighbour in the vocabulary: one deleted, added, changed or swapped letter away. If it has two, `typo-fits-several` is the result (if the asked muscle is one of the reachable ones), because nothing is guessed in the learner's favour.
4. The neighbour has at least five letters. Short words such as "ani", "oris", "шеи" and "рта" are never repaired.
5. With the word replaced, the text is an exact match. The muscles of that match are the answer; they must be the asked muscle alone for `right`.

Two letters wrong in one word, one letter wrong in each of two words, or a missing space are not forgiven. A typo inside one of the words `musculus`, `muscle` or `мышца` (five letters or more) counts as the one typo and the word is dropped.

The words that tell muscles apart are not a hand-made list. At build time the index finds every word that is the only difference between two accepted forms (same words except one, or the words of one form plus one more): longus and brevis, major and minor, superior and inferior, internus and externus, abductor and adductor, flexor and extensor, manus and pedis, первый and второй, and so on. They are `index.discriminators`. Rules 2 and 3 already stop a typo from crossing a pair at one-letter distance. The test over the data repeats this from the outside, for all pairs of the vocabulary that are at most two edits apart, so a change in the data that breaks it fails the test.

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

Words one edit apart in the vocabulary, where a typo of one is a real word and so is never repaired: abductor and adductor, laterales and lateralis, mediales and medialis, palmares and palmaris, plantae and plantar, plantares and plantaris, magnus and manus, thoracic and thoracis, diaphragm and diaphragma, urethrae and urethral, linguae and lingual, and four Latin spelling pairs of one word: buccinator and bucinator, and thyreo- and thyro- in sternothyroideus, thyrohyoideus, cricothyroideus and thyroarytenoideus. Some of these are two words for one muscle in two records (buccinator is a TA2 spelling, bucinator is not; the TA98 form is "buccinator"); they are listed here for the reader, and the typo rule treats all of them the same way.

## Index size and speed

Measured on the 242 records with Node 24; the same code runs in a browser.

| What | Value |
| --- | --- |
| Forms read from the records | 986 (242 x 3 main names, 242 TA98 forms plus 16 second forms, 2 alt) |
| Keys in the index (distinct word lists, after all readings) | 645 |
| Words in the vocabulary | 505 |
| The same index as JSON | about 64 KB |
| Memory held by the index | about 1.5 MB |
| Time to build it, once | about 10 ms |
| Code, minified | 6.9 KB, 3.0 KB gzipped |
| Time per answer | about 5 microseconds on average, at most about 1 ms for the first call; with a typo, a reordered answer, or a part, the same |

It is built at page load from the records the page already has. No server and no saved copy.

## Tests

`answers.test.ts` shows each rule on invented records (27 tests). `exhaustive.test.ts` runs on the real records (10 tests, about 2 seconds in all):

- every accepted form of every muscle, in many spellings each (as printed, upper and lower case, without "Musculus", "M." or "muscle", with them added, ё for е, hyphens as space, nothing or an en dash, no-break spaces, no full stops, и + breve, and look-alike letters of the other script): 8,963 answers, every one `right` for its muscle (`nearly` with `shared-name` only for the six shared texts);
- every main name that names one muscle is `right`, not `nearly`, in all three languages;
- no form of one muscle is right for another, except the shared names (the clash list above must match exactly);
- 218,164 one-letter slips of those forms, with and without "Musculus": every deletion, doubled letter, substitution by a neighbouring key (QWERTY and ЙЦУКЕН) and swap of neighbours. None names a muscle that the form does not name, none is another muscle's own name, and 97% are forgiven (the rest are in short words or in words with two neighbours);
- 270 pairs of vocabulary words at most two edits apart: for every form that holds one of them and every word one edit from the first and at most one from the second, the text is never right for the first muscle, and never right for the other muscle (0 crossings);
- the words that tell muscles apart are derived (239 of them): the test requires abductor, adductor, longus, brevis, major, minor, superior, inferior, internus, externus, manus, pedis, flexor, extensor, anterior, posterior, lateralis, medialis and ten Russian ones (длинный, короткий, большая, малая, сгибатель, разгибатель, отводящая, приводящая, верхняя, нижняя). "Первый" and "второй" are not among the names of the 242 muscles, so there is nothing to derive;
- short words are never repaired, parts of names, and the time per answer (under 1 ms).

Each rule was also checked to fail: with the one-neighbour rule, the known-word rule, the length rule or the order rule taken out, the tests fail.

## Gaps

- Common words with no source in the records are not accepted: "бицепс", "biceps" alone as a full answer (it only gives `part-fits-several`), "трицепс", "квадрицепс", "дельта", "lats" and the like. A list needs a source someone opened.
- The official TA2 Part 2 prints synonyms (a second Latin column, and English variants with American spelling). Its table is CC BY-ND 4.0 and may not be copied. If a list is wanted, it should be a JSON file of `{ muscleId, text, lang, source: { source: "fipat-ta2", locator: "<row>" } }`: single terms only, each typed by a person who opened that row, reviewed by a model of another family. A TA2 synonym that names another of our muscles must not be added to the muscle it is listed under. TA2 gives "Musculus puborectalis" as a synonym of pubo-analis (2406), and we have both as separate records (`added-puborectalis` holds "Musculus puborectalis"). Adding it to 2406 would make that answer right for both, so it would have to be a shared name (`nearly`), or be left out; the owner chooses. Today "Musculus puborectalis" is right only for `added-puborectalis`.
- British and American spellings. The records hold one English spelling, and TA2's second spelling column was not copied. A search of the official text's muscle chapter for -oe-, -ae- and -ise/-ize spellings found only rows that are not among our 242 (the oesophageal hiatus and its ligaments); the same chapter prints "Pubo-analis" and "Puboanalis", which the hyphen rule accepts. The Latin spellings "thyreo-" and "thyro-" are accepted where a record holds both (`names.la` and `printedLatin`).
- Russian case endings and word order variants that no source lists ("кисти", "стопы" added to the shared Russian names) are not accepted.
