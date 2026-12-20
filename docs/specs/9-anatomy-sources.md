# Anatomy sources (issue 9)

The procedure for authors and reviewers. The choice and its reasons are in [decision 0004](../decisions/0004-anatomy-sources.md), the evidence and a worked example in [research 07](../research/07-anatomy-sources.md).

A fact is one of five kinds: origin, insertion, nerve, artery, action. It lives in `facts` of a muscle record ([spec 3](3-muscle-data.md)) with a Russian text, an English text and sources.

## Procedure (the same for author and reviewer)

1. Split the fact into **assertions**: one muscle or part, one relation, one structure. A root, a branch and a variant are three assertions.
2. For each assertion and each source, open the source at the locator and write one outcome:

   | Outcome | Meaning |
   | --- | --- |
   | agrees | The passage states this assertion, for this muscle or part |
   | differs | The passage states something else about the same thing |
   | silent | The passage does not mention it |
   | not independent | It traces to the same passage as another source |
   | not found | The locator does not show it. Say so only after searching with line breaks and hyphens removed |

3. Decide for each assertion:
   - **publish:** at least two independent sources agree and no source, of any age, differs.
   - **publish with a reason:** two independent current sources agree and any other source, also a historical one such as Gray, differs. Name it and say why it loses.
   - **gap:** everything else, including one source only.

   The outcomes exclude each other: if any source differs, "publish" is not available.

   "Silent" never counts. A gap is listed in the pull request description (assertion, sources opened, reason) and is not in the data.
4. A passage counts for what it states, not for the title of its chapter. A regional or group chapter counts when it names this muscle and states the assertion.
5. The reviewer does steps 1 to 3 again, without reading the author's outcomes first, and must reach the same decision. A different decision on any assertion blocks the fact.

## Sources

Allowed: `statpearls` (main), `openstax-ap2e`, `bgmu-muscle-innervation`, `mkgtu-anatomy-helper`, `gray-1918`, and any other source that was opened and registered first. What each is good for is in research 07, section 1. If no StatPearls passage states the assertion, another registered source may be the first source.

Independence: open the reference lists. If two sources lead to the same passage they are one. Two StatPearls chapters are one source. Gray counts as independent when it states the assertion.

Never cited: Wikipedia, Wikidata (not registered; the validator rejects them as unknown sources). Not copied or translated: any StatPearls sentence or picture. Write the fact from the anatomy, in your own words, in both languages. Use the names in `muscles.json`.

## Locators

| Source | Written as |
| --- | --- |
| `statpearls` | `Brachialis Muscle, article-18501, updated 2023-02-21, Nerves`. The number is the archive member, not the NBK number |
| `gray-1918` | Printed page: `p. 444, Nerves`; an artery: `p. 618, internal pudendal, muscular`. Find the page from the running head |
| `openstax-ap2e` | `11.3, Table 11.4 Muscles of the Lower Jaw` |
| `bgmu-muscle-innervation` | `p. 22` |
| `mkgtu-anatomy-helper` | `PDF page 33` |
| `kolesnikov-ta-ru` | `A02.4.01.001, PDF p. 22` |

## Parts

A fact about a head, a belly or a part needs two passages that state it for that part, or for all parts of the muscle. An author's explanation never replaces a passage. If the part's Russian term is missing, the fact stays a gap. It is not written for the whole muscle. The part names and where their Russian terms are: research 07, section 3. `muscles.json` has no field for them; do not add one in a fact pull request.

## Russian

1. **Terms.** For every structure in a fact, in this order: Kolesnikov (research 07, section 4, with the head, larynx, eye and ear sections); then the official TA2 synonym columns and the matches recorded in spec 3; then the registered exceptions (2260, 2682, 2471). Read the page image. If none gives the term, it is a gap and so is the assertion that needs it. A generic term (for example "Промежуточное сухожилие", A04.0.00.045) is a term only; the assertion about the structure still needs its own passages.
2. **Wording.** Compare the Russian and English texts for meaning, part, relation, direction and limits. Then find a registered Russian source that supports the wording and give its locator. If there is none, the assertion is a gap. Nothing is published as "wording unverified".

## The artery

Open the StatPearls chapter at "Blood Supply and Lymphatics". Find a second independent passage that names the artery for this muscle (Gray: in the artery chapters, with artery and page). Otherwise it is a gap. Do not ask the owner.

## Reviewer, beyond the procedure

Reject, because the validator does not (it accepts duplicate citations, a single source and reversed language fields): the same source twice; two StatPearls chapters as two sources; one source; a Russian text in the English field or the reverse; a locator that cannot be opened; text copied or translated from StatPearls. A citation to an unregistered source such as Wikidata is already rejected by `pnpm check:muscles`.

## Who decides what

The owner tests the interface and checks no anatomy. Questions about access and licence may go to the owner. Questions about facts may not. The site says its content was checked by AI and not by a medical professional ([PRODUCT.md](../../PRODUCT.md)).
