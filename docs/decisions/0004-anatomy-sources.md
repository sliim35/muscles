# 0004. Sources for anatomy terms and facts

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20 (repaired the same day after three failed reviews)
- Evidence: [anatomy sources](../research/07-anatomy-sources.md), [muscle data spec](../specs/3-muscle-data.md)

## Decision

Names and facts have different sources.

**Names.** Latin and English names come from TA2 (`ta2-z-anatomy`, checked against `fipat-ta2`). Russian names come from the Russian Terminologia Anatomica (`kolesnikov-ta-ru`). All 242 approved muscle records have a sourced Russian label: Kolesnikov supplies 239, the Maikop textbook supplies two (TA2 2682 and 2471) and IS Paragraph supplies one (TA2 2260). The 51 part names (heads, bellies, parts) are not records. Research 07 section 1 says where each Russian term is, and which are missing.

**Facts.** A fact has one text in Russian, one in English, and a list of sources. The author restates the fact in their own words, in both languages. A fact is one of five kinds: origin, insertion, nerve, artery, action.

### The rules

1. **Main source: StatPearls**, one chapter for one muscle. It is current, it has references and it gave all five kinds for most single muscles. It gives only group-level answers for the deep back, the larynx, the abdominal wall and the pelvic floor.
2. **Second source: independent for that claim.** Follow the references. Two texts that go back to the same passage count as one. Two StatPearls chapters count as one source. Two modern sources without Gray are allowed. Allowed second sources: `openstax-ap2e` (origin, insertion, action; limbs and jaw), `bgmu-muscle-innervation` (nerve; limbs, back, head), `mkgtu-anatomy-helper` (origin, insertion, action; has errors), another book or paper the author opens and registers first, and `gray-1918` (below).
3. **Gray 1918** is historical support and the whole-body fallback. It counts as the second source only if (a) the modern source agrees with it on that assertion, (b) the claim is not one where 1918 terms or counts differ from today's, and (c) the page is cited. Its limits are named: old terms (Brachialis anticus), a single levator ani, nerve roots that differ from modern ones (popliteus: L4 to S1), and public domain in the United States only.
4. **Wikipedia and Wikidata never count as evidence.** They help to find a candidate and a term. A citation to either is rejected.
5. **One source, or an unresolved disagreement: not published.** The fact becomes a visible gap in the pull request: muscle, kind, assertion, sources opened, reason. "Nothing found" is also a gap.
6. **Each assertion is judged separately.** A root, a branch and a variant are three assertions. For each, the reviewer writes one of: agrees, differs, silent, not independent. **Silence is not contradiction.** If source B does not mention a branch that source A names, B is silent on that assertion and does not support it. The assertion then has one source and is a gap. Only a contradiction (different statements about the same thing) is a disagreement.
7. **Resolving a disagreement.** Judge the assertion, not the muscle: look for the cause (age, a merged table row, a copy error, a source that disagrees with itself). Then keep the account that two independent sources support. If neither has two, the assertion is a gap. Write down which account won and why. Examples are in research 07 section 6.
8. **The author's rules and the reviewer's outcomes are the same list.** Spec 9 has one table of outcomes. A fact passes only when every assertion has "agrees" from two independent sources.

### Reuse

9. **Facts in our own words, with a credit** (the citation and the locator). No copying, translating or adapting of StatPearls text or pictures: its licence is CC BY-NC-ND 4.0, and a translation is an adaptation. The Russian fact is written from the anatomy, not by translating the English chapter. For every registered source the table in research 07 section 3 states credit, licence, whether changes are allowed, share-alike and limits by country. `src/data/sources.json` says the same.
10. **Registered sources only.** Every source is in `src/data/sources.json` with its licence. To add one, open it first and record the licence text and where you read it.

### Locators

| Source | Locator written as |
| --- | --- |
| `statpearls` | `Brachialis Muscle, article-18501, updated 2023-02-21, Nerves` (title, article number from the archive, update date, section). The article number is **not** the NBK number |
| `gray-1918` | `p. 444` (printed page). A group paragraph: `p. 450, Nerves`. An artery: `p. 592, brachial, muscular branches` |
| `openstax-ap2e` | `11.5, Table 11.4 Muscles of the Lower Jaw` (section, table title). Say if it is an image |
| `bgmu-muscle-innervation` | `p. 22` |
| `mkgtu-anatomy-helper` | `PDF page 33` |
| `kolesnikov-ta-ru` | `A04.6.02.019, PDF p. 52` (TA98 code, PDF page) |
| `wikipedia-en`, `wikipedia-ru`, `wikidata` | **not allowed** in the sources of a fact |

### Russian

11. **Terms.** Every structure named in a fact (muscle, bone, nerve, artery, attachment) has its Russian term from Kolesnikov, with code and PDF page. Bones are in part 1 on PDF pages 8 to 30, joints and ligaments 31 to 41, muscles 42 to 61, arteries 102 to 119, peripheral nerves 174 to 185. A missing term, or one that differs from TA2 (pronator teres: humeral and ulnar head against superficial and deep head), is a gap. Nobody invents a Russian term.
12. **Wording.** The sentence is checked against a Russian textbook that was opened and registered (`mkgtu-anatomy-helper`, `bgmu-muscle-innervation`), with a locator. If no Russian source covers the muscle (larynx, pelvic floor, so far), the fact still needs its two sources in English, but its Russian wording is marked "terms only, wording unverified" and the reviewer decides. Unverifiable wording is a gap.
13. **Parts.** A fact about a part (a head, a belly, a segment) rests on a source that describes that part, or on a whole-muscle source and a sentence in the pull request that says why it is true of the part.

### The artery

14. **One workflow.** Open the StatPearls chapter at "Blood Supply and Lymphatics". Then look for a second independent source: a source the author opened and registered that names the muscle's artery. If it is Gray, find the artery in the artery chapters and cite the page (for example `p. 592, brachial, muscular branches`). If a chapter gives the artery only for a group (the back, the quadriceps, the larynx), the fact is about the group and not the muscle, and the muscle's fact is a gap. **Escalation:** a muscle whose artery has no second source after both steps goes on the gap list. The owner is not asked. A gap list that is long for arteries is expected (research 07 section 4).

### Roles

15. **The owner tests the interface and checks no anatomy.** Questions about access and licence may go to the owner (for example: how to credit sources on the site, or which licence the site content takes). Questions about facts may not.

## What I could not settle

- **Puborectalis and pubo-analis (TA2 2406).** The naming is settled: TA2 row 2406 is "Musculus puboanalis" with puborectalis as a synonym; Kolesnikov prints both as separate rows; both records stay. Which structure a source means is not settled, so a fact that both could take is a gap. See research 07 section 1.
- **Whole-muscle names.** TA2 2260, 2682 and 2471 have no source that prints the exact Russian name. Research 07 section 1 lists what each source prints.
- **Storage of part names.** `muscles.json` has no place for a head or a belly. This is a schema question and is left as a follow-up for the tool-builder.
- **How to credit StatPearls and OpenStax on the site.** OpenStax's attribution wording is on its book page, which was not opened in this repair.

## What would change this

If a modern open source gives the artery for muscles, it becomes the second source for arteries and most artery gaps go away. If the owner decides the site content licence, rule 9 is checked against it. If a Russian university publishes an open textbook with all five kinds, it becomes the Russian check source.

## Known problems

- Gray 1918 uses older names and facts. It treats the levator ani as one muscle and has no separate puborectalis entry.
- StatPearls chapters differ in age: from 2023 to 2026. Two chapters in the sample contradict themselves or each other (genioglossus nerve, popliteus roots against Gray). Research 07 section 6 lists them.
- OpenStax tables are partly images. Rows for masseter are structured text in section 11.3.
- The BGMU manual is hosted by another university. Find the BGMU copy before relying on the address.
- A StatPearls chapter can be revised after we read it. The locator has the update date. A reviewer opening the current version should compare the date.
