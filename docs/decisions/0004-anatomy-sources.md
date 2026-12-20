# 0004. Sources for anatomy terms and facts

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [anatomy sources](../research/07-anatomy-sources.md). Procedure: [spec 9](../specs/9-anatomy-sources.md)

## Decision

**Names.** Latin and English names are those of the record: TA2, with the exceptions documented in [spec 3](../specs/3-muscle-data.md) (puborectalis, the Latin of 2198). Russian names are those of the record: Kolesnikov, except 2260, 2682 and 2471, which keep their present sources. Each is printed in its source (research 07, section 3).

**Facts.** One text in Russian, one in English, and sources. The author restates the fact in their own words.

1. **Main source: StatPearls.** The assertion in the passage counts, not the title of the chapter. A regional chapter is fine when it names the muscle. If no StatPearls passage states the assertion, another registered source may be the first source; the assertion still needs a second.
2. **Second source: independent for that assertion.** Follow the references. Two passages that trace to the same text count as one. Two StatPearls chapters count as one. Two modern sources without Gray are allowed.
3. **Gray 1918:** historical support and whole-body fallback. It counts as an independent source when it states the assertion. Its limits: older terms, a single levator ani, nerve roots that differ from modern ones, and public domain in the United States only.
4. **Wikipedia and Wikidata never count.** They help to find things. They are not registered.
5. **One decision for each assertion**, from one outcome for each source (agrees, differs, silent, not independent, not found):
   - **publish:** two independent sources agree and no source, of any age, differs.
   - **publish with a reason:** two independent current sources agree and any other source, also a historical one, differs. Name it and say why it loses (for example: it is older, it contradicts itself, it states a different part).
   - **gap:** everything else.

   The three outcomes exclude each other: if any source differs, "publish" is not available.

   "Silent" never counts for or against. The reviewer repeats the same procedure and must reach the same decision.
6. **A gap is not published.** It is listed in the pull request: assertion, sources opened, reason.
7. **Parts.** A fact about a head, a belly or a part needs two passages that state it for that part, or for all parts. An explanation by the author never replaces a passage. A part-specific fact is never widened to the whole muscle because the part's term is missing.
8. **Russian terms.** For every structure named: first Kolesnikov (research 07, section 4, including the sections for the head, larynx, eye and ear), then the official TA2 synonyms and the matches recorded in spec 3, then the registered exceptions. Then another Russian source, which may be opened and registered with its rights notice when it names the same structure at the same scope (both locators are recorded). Only then is it a gap. Nobody invents a term.
9. **Russian wording.** A registered Russian passage must support the same relation with the same qualifier (for example "often" or "usually"). A Russian term alone is not enough. Without such a passage the fact is a gap in both languages and is not published. The reviewer also compares the two texts for meaning, part, relation, direction and limits.
10. **Reuse.** The project uses facts only, with a credit, and copies, translates or adapts nothing, also where a licence would allow more. What each licence allows, and what the project does, is in research 07 section 2 and in `src/data/sources.json`. Every source is registered there before it is cited.
11. **The owner tests the interface and checks no anatomy.** Questions about access and licence may go to the owner. Questions about facts may not.

## Questions for the owner (licence, not anatomy)

- Kolesnikov's publisher reserves all rights and bars storing or reproducing without written permission. The project cites single terms with code and page. Is that acceptable?
- How should the site credit its sources, and which licence does its own text take?

## What stays open

- `muscles.json` has no field for the names of parts (follow-up for the tool-builder).
- TA2 2162 and 2200 stay gaps until a Russian source that names the same structure at the same scope is registered. No Russian term for them is in an opened, registered source.
- Which structure a source means by pubo-analis or puborectalis (research 07, section 3): if the passage does not say, the fact is a gap.
- Most artery assertions will be gaps until a modern second source is registered.
