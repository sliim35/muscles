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
7. Look-alike letters. Latin and Cyrillic letters that look alike are one letter: a/а, c/с, e/е, o/о, p/р, x/х, y/у, and k/к, m/м, t/т, h/н, b/в (the pairs that are alike in capitals). So "cгибатель" typed with a Latin c is accepted, and so is a Cyrillic "а" in a Latin word. The word keeps its own script otherwise, so a Russian and a Latin name can only meet if every letter is a look-alike; the unit test finds none.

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

A part counts only when it has at least one word of four letters or more that is not one of the words that tell muscles apart (derived below), so "major" or "longus" alone is not a part of a name.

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

Found by building the index and looking for a text that names more than one muscle. A shared name makes `nearly` when the asked muscle is one of them and `other` (with all ids) when it is not.

| Text, after the steps above | Muscles | Source of the clash |
| --- | --- | --- |
| червеобразные (Червеобразные мышцы) | 2532 hand, 2685 foot | Russian names |
| тыльные межкостные (Тыльные межкостные мышцы) | 2533 hand, 2686 foot | Russian names |
| lumbricales (M. lumbricales, Mm. lumbricales) | 2532, 2685 | printedLatin; TA2 has "manus" and "pedis" |
| interossei dorsales | 2533, 2686 | printedLatin |
| abductor digiti minimi | 2529 hand, 2679 foot | printedLatin; TA2 and the Russian names tell them apart |
| flexor digiti minimi brevis | 2530 hand, 2682 foot | printedLatin; the Russian names tell them apart |

All six also have the other word order in the same pairs. These clashes exist only after "Musculus", "M." or "muscle" is dropped, or only in printedLatin; the TA2 names "Musculi lumbricales manus" and "pedis" never clash. No other pair of muscles shares any form, in any language, in any word order. The exhaustive test asserts this list, so a new clash fails it.

Other places where a short text fits several muscles, but which are not exact matches and so never `right`: single words that appear in many names ("rectus", "biceps", "digiti") give `part-fits-several`.

## Index size and speed

The numbers below were measured on the real data (see the last section).

## Tests

`answers.test.ts` shows each rule on invented records. `exhaustive.test.ts` runs on `src/data/muscles.json`:

- every accepted form of every muscle, as printed, in upper case, with ё typed as е, with "Musculus", "M." or "muscle" added or left out, and with look-alike letters swapped, is `right` for that muscle;
- no accepted form of one muscle is `right` for another muscle, except the six shared names above;
- for every accepted form, every deletion, every doubled letter, every substitution by a neighbouring key (Latin and Russian layouts) and every swap of neighbours: the result is never `right` for a muscle that is not named by the form, and never `right` by a typo for a muscle other than the one the form names;
- every pair of vocabulary words at most two edits apart, in both directions;
- the shared-name list above.

## Gaps

- Common words with no source in the records are not accepted: "бицепс", "biceps" alone as a full answer (it only gives `part-fits-several`), "трицепс", "квадрицепс", "дельта", "lats" and the like. A list needs a source someone opened.
- The official TA2 Part 2 prints synonyms (second Latin column, English variants, American spelling). Its table is CC BY-ND 4.0 and may not be copied. If a list is wanted, it should be: a JSON file of `{ muscleId, text, lang, source: { source: "fipat-ta2", locator: "<row>" } }`, each entry typed by a person who opened the row, only single terms, reviewed by another model family. A TA2 synonym that names another of our muscles must not be added to the muscle it is a synonym of: TA2 gives "Musculus puborectalis" as a synonym of pubo-analis (2406), and we have both as separate records. Adding it would make an answer of 2406 right for 2405's neighbour 2406 and break "never mixed up". Such an entry is listed as a known clash, and is accepted for neither muscle until the owner chooses.
- British and American spellings. The records hold one English spelling, and TA2's second spelling column was not copied. The muscle chapter of the text holds no pair that differs only in spelling for our 242 names except hyphen forms ("Pubo-analis" and "Puboanalis"), which the hyphen rule accepts. The Latin spellings "thyreo-" and "thyro-" are accepted where a record holds both (`names.la` and `printedLatin`).
- Russian case endings and word order variants that no source lists ("кисти", "стопы" added to the shared Russian names) are not accepted.
