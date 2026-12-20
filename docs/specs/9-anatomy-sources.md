# Anatomy sources (issue 9)

For authors and reviewers who write or check facts. The reasons are in [decision 0004](../decisions/0004-anatomy-sources.md), the evidence in [research 07](../research/07-anatomy-sources.md).

A fact is one of five kinds: origin, insertion, nerve, artery, action. It lives in `facts` of a muscle record (see [muscle data](3-muscle-data.md)) with a Russian text, an English text and sources.

## The rule in one table

| Source | Main | Second (independent) | Never |
| --- | --- | --- | --- |
| `statpearls` | Yes, one chapter for one muscle | No: two StatPearls chapters are one source | Copy, translate or adapt its text or pictures |
| `openstax-ap2e` | | Origin, insertion, action. Limbs and jaw | Copy tables or pictures |
| `bgmu-muscle-innervation` | | Nerve. Limbs, back, head | |
| `mkgtu-anatomy-helper` | | Origin, insertion, action. Check the row against another source: it has errors | |
| `gray-1918` | | Only under the limits in decision 0004, rule 3 | Used alone |
| Other book or paper | | Yes, after it is opened and registered | |
| `wikipedia-en`, `wikipedia-ru`, `wikidata` | | | Cited. Allowed only to find a candidate |

Every assertion of a fact needs the main source and one independent second source. Otherwise the fact is a **gap** and is not published.

## Outcomes (the same list for author and reviewer)

For every assertion, write one of these. The author writes it while working, the reviewer writes it again.

| Outcome | Meaning | Effect |
| --- | --- | --- |
| **agrees** | The source states this assertion, at the locator | Counts |
| **differs** | The source states something else about the same thing | Disagreement: see below |
| **silent** | The source does not mention it | Does not count. Not a disagreement |
| **not independent** | The source goes back to the same passage as another one cited | Counts as the other source |
| **not found** | The locator does not show the assertion | Fix the locator or drop the source |

A fact passes when **every** assertion has "agrees" from two independent sources. Any other outcome on any assertion keeps that assertion out until it is fixed or becomes a gap.

An assertion is one thing a source can state or leave out: a root (L5 to S1), a branch (a radial branch to the brachialis), a variant (a median branch), one origin, one insertion. A fact that has three assertions needs three outcomes.

## Author

1. Open each source at the muscle. The files to keep on your machine, with their hashes, are in research 07 section 8.
2. For each kind, find each assertion in the StatPearls chapter. Write the locator as you go.
3. Find the same assertion in a second source that is independent (see "Independence"). If it is not there, the assertion is a gap. Do not go on from memory.
4. If two sources differ, apply "Disagreements".
5. Write the English text and the Russian text in your own words. Do not copy a sentence or a table row. Do not translate a StatPearls sentence: write the fact from the anatomy. Use the names in `muscles.json` for muscles and TA2 terms for English, Kolesnikov terms for Russian.
6. Add the fact with its sources. Use the next free ID of that kind (`origin-1`, `origin-2`). Never reuse an ID.
7. List every gap in the pull request description: muscle, kind, assertion, sources opened, why. A gap goes in the description, not in the data.
8. For a part of a muscle, follow "Parts".

## Independence

- Two StatPearls chapters count as one source.
- To check independence, open the reference list of each source. If both lead to the same passage, they are one source. The chapter may cite another chapter: follow it.
- Wikipedia may repeat Gray or StatPearls. It never counts.
- A source that copies another is not independent of it.

## Locators

See the table in decision 0004. Key points:

- `statpearls`: `Brachialis Muscle, article-18501, updated 2023-02-21, Nerves`. The article number is the number in the archive member `article-N.nxml`. It is not the NBK number.
- `gray-1918`: printed page. The text file has no page breaks. Find the printed page from the running head ("444 MYOLOGY"). A muscle that starts at the foot of a page is written as a range, such as `pp. 439-440`.
- `kolesnikov-ta-ru`: `A04.6.02.019, PDF p. 52`.

## Russian terms and wording

1. **Every structure named in a fact has a Russian term**, with a locator in Kolesnikov. Where to look (PDF pages, part 1): bones 8 to 30; joints and ligaments 31 to 41; muscles 42 to 61; arteries 102 to 119; veins 119 to 130; peripheral nerves 174 to 185; autonomic nerves 185 to 189.
2. **Read the page image, not the text layer.** The text layer has slips (`AO4`, a space inside a word).
3. **Missing or different term:** the term is not printed, or the printed Latin differs from TA2 (for example the pronator teres heads). It is a gap. Do not translate and do not match by position.
4. **Wording.** Check the Russian sentence against a Russian textbook that is registered (Maikop, BGMU) and give the page. If no Russian textbook covers the muscle, mark the fact "terms only, wording unverified" in the pull request and the reviewer decides. Unverifiable wording is a gap.
5. The Volgograd larynx lesson and the Karelina and Kim pelvic floor lecture were not opened. Do not cite them unless an author opens and registers them first.

## Parts and the missing Russian terms

The 51 part names (research 07 section 1) are not records. For a fact about a part:

- The Russian term comes from Kolesnikov at the page listed in research 07 section 1. Read the page image.
- Not printed (2162 intermediate tendon of the digastric, 2200 external part of the thyro-arytenoid): the part is a gap. The fact is written for the whole muscle, or it waits.
- Different (2479, 2480): gap until a source says the two pairs are the same.
- Printed as muscles, not parts (2309, 2310): treat as the muscles Kolesnikov prints.
- Record the term with the code and page in the pull request. `muscles.json` has no field for a part name. A schema change is a follow-up for the tool-builder. Do not add the field in a fact pull request.

## Disagreements

1. Take each assertion alone.
2. Tell silence from contradiction. If one source names a branch and the other does not mention it, the second is silent. The branch has one source: it is a gap.
3. For a contradiction, look for the cause: age, a table that merges parts, a copy error, a source that disagrees with itself.
4. Keep the account that two independent sources give. Write which account won and why in the pull request.
5. If no account has two independent sources, the assertion is a gap.
6. A source that is plainly wrong (it disagrees with itself) is not cited for that assertion. List it as "source error".

Examples are in research 07 section 6 (brachialis nerve, popliteus root, genioglossus nerve, FDP insertion, palatoglossus nerve).

## The artery

One workflow:

1. Open the StatPearls chapter at "Blood Supply and Lymphatics".
2. Find a second independent source that names the muscle's artery. For Gray 1918, look in the artery chapters, not under the muscle, and cite the artery and the page.
3. If the chapter gives the artery only for a group (back muscles, quadriceps, larynx), the fact is about the group. The muscle's fact is a gap.
4. If the second source cannot be found: it is a gap. Do not ask the owner, who does not check anatomy.

## Reviewer

You must be a different model family from the author. For each assertion:

1. Open every cited source at its locator. Opening a StatPearls chapter means reading the member of the archive (or the current chapter, and comparing the update date).
2. Write one outcome from the table above. Agreement from memory does not count.
3. Check independence by opening the reference lists.
4. Check Russian: each term against Kolesnikov at its locator on the page image, the sentence against a Russian textbook or the "wording unverified" mark.
5. Check that no sentence or table row is copied from a source we may not copy, and that the Russian is not a translation of StatPearls wording.
6. Reject a fact that has any of these (the validator does not catch them):
   - a citation to `wikipedia-en`, `wikipedia-ru` or `wikidata`
   - the same source twice, or two StatPearls chapters as "two sources"
   - one source only
   - a source that is a copy of another (circular corroboration)
   - a Russian text in the English field, or the reverse
   - a locator that cannot be opened
   - a part fact resting on a whole-muscle source with no sentence that says why it is true
7. Any outcome other than "agrees" blocks the assertion until the author fixes it or removes it.

## Who decides what

- The owner tests the interface. The owner checks no anatomy.
- Questions about **access and licence** (how to credit a source on the site, which licence our own text takes, whether a book may be used) may go to the owner.
- Questions about **facts** may not.

## Fixed rules

- No source, no fact. Leave it out and list the gap.
- Only the sources in `sources.json`. Adding one needs the licence text opened and recorded.
- The site says its content was checked by AI and not by a medical professional ([PRODUCT.md](../../PRODUCT.md)). Facts are for learning, not for clinical use.

## Tests

`pnpm check:muscles` fails if a fact cites a source that is not in `sources.json`, or has none. It also accepts duplicate citations, Wikidata, a single source and reversed languages, so these are rejected by the reviewer by hand (see "Reviewer"). A script is added when the first batch of facts exists.
