# Anatomy sources (issue 9)

For authors and reviewers who write or check facts. The reasons are in [decision 0004](../decisions/0004-anatomy-sources.md), the evidence in [research 07](../research/07-anatomy-sources.md).

A fact is one of five kinds: origin, insertion, nerve, artery, action. It lives in `facts` of a muscle record (see [muscle data](3-muscle-data.md)) with a Russian text, an English text and at least one source.

## Which sources

| Kind | Primary | Second | Russian check |
| --- | --- | --- | --- |
| Origin, insertion, action | `gray-1918` | `openstax-ap2e`, else `wikipedia-en` | `mkgtu-anatomy-helper`, else `wikipedia-ru` |
| Nerve | `gray-1918` | `bgmu-muscle-innervation`, else `wikipedia-en` | `bgmu-muscle-innervation`, else `wikipedia-ru` |
| Artery | `gray-1918` artery chapters | `wikipedia-en` | `wikipedia-ru` |

Cite at least two sources per fact, and include the Russian check when one has the muscle. Do not cite `wikidata`. Do not cite a source that is not in `src/data/sources.json`.

## Author

1. Open each source at the muscle. The files to keep on your machine, with their hashes, are in research 07 section 6.
2. For each kind, find the fact in the primary source. Write down the locator as you go (formats below).
3. Find the same fact in the second source. If it is not there, or the two disagree, see "Disagreements". Do not go on from memory.
4. Write the English text and the Russian text in your own words. Do not copy a table row or a sentence from a source that is not public domain. Use the names in `muscles.json` for muscles and TA2 terms for bones and nerves.
5. Add the fact with its sources. Use the next free ID of that kind (`origin-1`, `origin-2`). Never reuse an ID.
6. List every gap: muscle, kind, sources you opened. A gap goes in the pull request description, not in the data.
7. For a part of a muscle, say in the pull request why the whole-muscle source is true for the part.

## Locators

| Source | Write | Example |
| --- | --- | --- |
| `gray-1918` | printed page; add the paragraph for a group; for an artery, the artery's name | `p. 444`; `p. 450, Nerves`; `p. 589, posterior humeral circumflex` |
| `openstax-ap2e` | section and table title | `11.5, table Muscles That Move the Forearm` |
| `wikipedia-en`, `wikipedia-ru` | article title and revision number | `Brachialis muscle, oldid 1369774255` |
| `bgmu-muscle-innervation` | page | `p. 22` |
| `mkgtu-anatomy-helper` | PDF page | `PDF page 33` |

Gray 1918 has no page breaks in the text file. Find the printed page from the running head ("444 MYOLOGY"). A muscle that starts at the foot of one page is written as a range, such as `pp. 439-440`.

## Disagreements

1. Find the cause: age, a table that merges parts, a copy error.
2. Write what the sources share. If a branch or a variant is described by one source only, say so in the text and cite that source for that part.
3. If it still matters (nerve, artery), write both versions in one fact and cite each.
4. A source that is plainly wrong (it disagrees with itself) is not cited for that fact. Put it on the gap list as "source error".
5. If none of this settles it, leave the fact out and list it.

Examples found while writing this record: brachialis nerve (the radial branch), brachialis insertion (tuberosity and coronoid process), flexor digitorum profundus (insertion in the Maikop textbook says fingers 2 to 4). See research 07 section 5.

## Reviewer

You must be a different model family from the author. For each fact:

1. Open every cited source at its locator. For Wikipedia, open the revision number, not the current page.
2. Write one of: agrees, differs, not found. Agreement from memory does not count.
3. Check the Russian text against the Russian names in `muscles.json`, and the two texts against each other.
4. Check that no sentence or table row is copied from a source that is not public domain.
5. Any "differs" or "not found" blocks the fact until the author fixes it or removes it.

## Fixed rules

- No source, no fact. Leave it out and list the gap.
- Only the sources in `sources.json`. Adding one needs the licence text opened and recorded.
- Gray 1918 is old: when it is the only source that gives the fact, the second source must still agree.
- The site says its content was checked by AI and not by a medical professional ([PRODUCT.md](../../PRODUCT.md)). Facts are for learning, not for clinical use.

## Tests

`pnpm check:muscles` fails if a fact cites a source that is not in `sources.json`, or has none. The two-source rule and the locator format are checked by the reviewer, not by a script. A script is added when the first batch of facts exists.
