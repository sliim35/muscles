# 0004. Sources for anatomy terms and facts

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [anatomy sources](../research/07-anatomy-sources.md), [muscle data spec](../specs/3-muscle-data.md)

## Decision

Names and facts have different sources.

**Names (already done).** Latin and English names come from TA2 (`ta2-z-anatomy`, checked against `fipat-ta2`). Russian names come from the Russian Terminologia Anatomica (`kolesnikov-ta-ru`). All 242 muscles have one. Three exceptions are listed in research 07 section 1, with better sources to propose.

**Facts.** A fact has one text in Russian, one in English, and a list of sources. The author restates the fact in their own words in both languages. Muscle names in the text are the names in `muscles.json`.

| Kind | Primary source | Second source | Russian check |
| --- | --- | --- | --- |
| Origin, insertion, action | `gray-1918` | `openstax-ap2e` where it has a row; else `wikipedia-en` | `mkgtu-anatomy-helper` where it has a row; else `wikipedia-ru` |
| Nerve | `gray-1918` | `bgmu-muscle-innervation` where it has a row; else `wikipedia-en` | `bgmu-muscle-innervation`, else `wikipedia-ru` |
| Artery | `gray-1918`, artery chapters (found by the artery) | `wikipedia-en` | `wikipedia-ru` |

Why Gray 1918 first: it is the only source I opened that covers the whole body, including the larynx and the pelvic floor, with printed page numbers and a lawful, stable address. It is public domain (our reading, for the United States), so we may quote, translate and adapt it. Its weakness is age. It also lacks the artery in the muscle entries.

Why the others second: OpenStax is newer and gives origin, insertion and action in tables, but nothing on nerves or arteries and no larynx. The Belarusian manual is a university text that lists the nerve for the limbs, back and head. The Maikop textbook is a compact handout with some errors. Wikipedia covers all five kinds but has few references, so it is a check and never the only source.

There is **no open Russian source for the whole body**. For Russian, the author reads the Russian check source, compares it with the English primary, and writes the Russian fact with the Russian terms already in `muscles.json`. If a Russian source does not exist for a muscle (larynx, pelvic floor), the fact is cited to the English sources only. The reviewer checks the Russian wording against the Russian names.

## Rules

1. **Two sources per fact.** A fact needs the primary source and one more source that gives it. If only one source gives it, the fact stays out and goes on the gap list. This is stricter than the schema, which needs one. The review process in `PRODUCT.md` stays the same: the reviewer opens each cited source.
2. **No source, no fact.** If no opened source gives it, leave it out. Do not fill it from memory. List the gap (muscle, kind, sources tried).
3. **Locators.** Every source reference has a locator the reviewer can open:

   | Source | Locator written as |
   | --- | --- |
   | `gray-1918` | `p. 444` (printed page). A group paragraph: `p. 450, Nerves`. An artery: `p. 589, posterior humeral circumflex` |
   | `openstax-ap2e` | `11.5, table Muscles That Move the Forearm` (section number, table title) |
   | `wikipedia-en`, `wikipedia-ru` | `Brachialis muscle, oldid 1369774255`. Never the current page |
   | `wikidata` | not allowed as a source of a fact |
   | `bgmu-muscle-innervation` | `p. 22` |
   | `mkgtu-anatomy-helper` | `PDF page 33` |

4. **When sources disagree**, in this order:
   1. Look at the cause: age, a table row that merges parts, a copy error. Write what the sources have in common, for example "the musculocutaneous nerve; a branch from the radial nerve is also described", and cite the sources that support each part.
   2. If the difference is a real difference between textbooks and matters to a student (nerve, artery), write both versions in one fact and cite each.
   3. If a source is plainly wrong (a table that disagrees with itself, a misspelling), do not cite it for that fact, and list it in the gap list as "source error".
   4. If this does not settle it, leave the fact out and list it.
5. **A fact about a part** (a head, a segment, one of the three multifidus entries) may rest on a source about the whole muscle only if the fact is true for every part. The pull request says so.
6. **Wikipedia and Wikidata.** Wikipedia only as second source or Russian check, at a fixed revision. Wikidata never as a source.
7. **Wording.** Restate in our own words. Do not copy tables or figures from OpenStax, Wikipedia, the BGMU manual or the Maikop textbook. Public domain Gray may be quoted, but facts are still written fresh, in both languages.
8. **Registered sources only.** Every source is in `src/data/sources.json` with a licence. To add one, open it first and record the licence text.

## Needs the owner

- **Artery.** No open book gives it for the muscle, and Wikipedia is thin. Under rule 1, arteries will be mostly gaps until the owner decides: (a) accept Gray's artery chapters plus Wikipedia as above, or (b) check a commercial textbook in a library, or (c) open StatPearls (see below) and add it.
- **StatPearls** was not opened (a robot check blocked the pages, the bulk file was too slow). If its licence allows citing facts, it would cover all five kinds and give a modern second source. This is the first thing to try.
- **Licence of our own text.** The site content has no licence chosen. It matters only if text from a CC BY-SA or CC BY-NC-SA source is copied, which these rules forbid.
- **Russian commercial textbooks** (Sapin, Prives, Gaivoronsky, Sinelnikov's atlas) cannot be opened by an agent. The owner may check a few of the hard cases in a library.

## What would change this

If StatPearls or another modern source with all five kinds is lawful to cite, it becomes the second source for all kinds in English, and Gray is kept as the whole-body fallback. If a Russian university publishes an open textbook with origin, insertion, nerve, artery and action, it becomes the Russian check source.

## Known problems

- Gray 1918 uses older names and has older facts. It treats the levator ani as one muscle and has no separate puborectalis entry.
- Nerve and action are often given for a group, so the locator names the group paragraph.
- The OpenStax tables are images. I read the images for deltoid, supraspinatus, brachialis and flexor digitorum profundus. The rows for the rectus femoris, masseter and pubococcygeus were read from the alt text only.
- The BGMU manual is hosted by another university. Find the BGMU copy before relying on the address.
