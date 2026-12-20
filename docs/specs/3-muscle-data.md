# Muscle data (issue 3)

One stable record per muscle. The 3D model, lessons and quizzes read the same record and never keep their own copy of a name or an ID.

## Where it lives

| File | Owner | Content |
| --- | --- | --- |
| `src/data/muscles.json` | tool-builder | The records, one array, sorted by region order then TA2 ID |
| `src/data/unresolved.json` | tool-builder | Muscles that are counted but have no record because no Russian name with a source exists yet. Empty now, and the build fails if it is not |
| `src/data/approved-muscles.json` | tool-builder, reviewed | The reference: the 242 approved muscles, each with its region, in the documented order. See "The approved list" |
| `src/data/sources.json` | tool-builder | Every source a record may cite: ID, title, URL, date opened, licence |
| `src/data/ta2-muscle-chapter.json` | generated | TA2 rows 2040 to 2687 (ID, English, Latin) with commit and licence of the table |
| `src/data/ta2-row-index.json` | generated | Which TA2 row numbers exist, as ranges: in the official Part 2 and in the Z-Anatomy table. Numbers only. See "Which rows a fact may cite" |
| `src/data/ta2-corrections.json` | tool-builder | Sourced corrections of names in the TA2 table. See "Latin and English names" |
| `src/data/expected-counts.json` | tool-builder | 242 in total and the count per region, from `docs/research/05-coverage-gaps.md` section 2.2 |
| `src/data/muscle-schema.mjs` | tool-builder | The record schema (zod) and `checkMuscles` |
| `scripts/lib/find-ta2.mjs` | tool-builder | Finds the pinned TA2 CSV |
| `scripts/index-ta2-rows.mjs`, `scripts/lib/ta2-rows.mjs`, `scripts/lib/find-vendor.mjs` | tool-builder | Make `ta2-row-index.json` (`pnpm data:ta2-index`) |
| `src/content.config.ts` | tool-builder | Astro content collection `muscles`; its loader runs the whole-list check |

Other roles propose changes to the tool-builder, who is the only writer of these files.

`ta2-muscle-chapter.json` is made from the pinned, git-ignored `vendor-models/z-anatomy/4a317a3b/TA2.csv` by `pnpm data:ta2`. The CSV is looked for in this checkout and then in the main checkout (found with `git rev-parse --git-common-dir`, so it works from a worktree); an explicit path argument wins. It checks the file's SHA-256 first. TA2 is CC BY-SA 4.0 (Z-Anatomy, commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`). Running it twice gives the same file. The committed snapshot lets CI check IDs without the ignored CSV.

`ta2-row-index.json` is made by `pnpm data:ta2-index` from two pinned, git-ignored inputs: the Z-Anatomy `TA2.csv` and the official Part 2 (`vendor-models/ta2-official/FIPAT-TA2-Part-2.pdf`, with its text layer `part2.txt`). `part2.txt` was made with pypdfium2 5.15.2: `get_textpage().get_text_range()` of each page, pages joined with a form feed, carriage returns removed. The script checks the SHA-256 of all three files first, reads only row numbers (the official table is CC BY-ND 4.0; no term of it is copied), and fails if rows 351 to 2771 are not each found once and in order (a repeated row number is refused). `--out <file>` writes elsewhere; the test that checks the script writes to a temporary file and compares it with the committed one, and runs only when the CSV, `part2.txt` and the PDF are all present. Running it twice gives the same file; a unit test shows that when the inputs are on the machine, and that a file with another checksum is refused.

## The record

```json
{
  "id": "ta2-2452",
  "ta2Id": 2452,
  "region": "upper-limb",
  "names": {
    "la": { "text": "Musculus deltoideus", "source": { "source": "ta2-z-anatomy", "locator": "2452" } },
    "en": { "text": "Deltoid muscle", "source": { "source": "ta2-z-anatomy", "locator": "2452" } },
    "ru": { "text": "Дельтовидная мышца", "source": { "source": "kolesnikov-ta-ru" }, "ta98": "A04.6.02.002", "printedLatin": "M. deltoideus", "page": 52 }
  },
  "facts": []
}
```

- `names.la` and `names.en` must equal the TA2 row, or its entry in `ta2-corrections.json`, and cite the record's own row. Two exceptions cite another source: puborectalis, which has no TA2 row, and the Latin correction for 2198 (see "Which rows a fact may cite"). `names.ru` is required and cites the source that was opened; see "Russian names".
- `region` is one of the 15 regions in `expected-counts.json`.
- `facts` is empty now. Later issues add origin, insertion, nerve, artery and action facts: `{ "id": "origin-1", "kind": "origin", "ru": "...", "en": "...", "sources": [{ "source": "...", "locator": "p. 12" }] }`. A fact must have at least one source. Fact IDs are unique inside a muscle and are never reused. Adding facts changes no existing ID.

## ID rules

- `id` is `ta2-<TA2 ID>`. It is written once and never changed, even if a name is corrected.
- An entry that has no TA2 row (puborectalis) has `ta2Id: null`, an `id` of the form `added-<slug>`, and `addedBecause` with a reason and a source. Its Latin and English names come from the Russian TA98 list, which prints both. "M." is written out as "Musculus" in the Latin name. Nothing else may use that form.
- Segmental and regional groups follow `docs/research/05-coverage-gaps.md` section 2.1: heads and parts are children and get no record.

## Sources

Registered sources: `ta2-z-anatomy` (Latin and English names, locator is the TA2 ID and must equal the record's own), `fipat-ta2` (the official TA2 publication, for corrections), `kolesnikov-ta-ru` (Russian names), and two others used for single Russian names (`mkgtu-anatomy-helper`, a Maikop textbook; `paragraph-deep-back-muscles`, an online reference). Each entry in `sources.json` has an ID, title, URL, the date it was opened, and a licence. A record cites a source by ID with an optional locator (page, entry or item ID). Model memory is not a source.

## Which rows a fact may cite

Only a fact may cite any row. A name or a correction that cites TA2 cites the record's own row; the check refuses a name that cites a different row. Every Russian name, and every name and `addedBecause` of an entry without a TA2 row (puborectalis), may not cite a TA2 table at all. The names that legitimately cite another source are: the Russian names (`kolesnikov-ta-ru`, or another registered source for 2260, 2682 and 2471 as listed under "Russian names"), puborectalis (its Latin and English names and its `addedBecause` cite `kolesnikov-ta-ru`), and the Latin name of 2198, whose correction cites `kolesnikov-ta-ru`. A fact may cite any row that exists in the source it names, because a fact about a muscle can rest on a row outside the muscle chapter (a joint, a fascia, a nerve):

- `fipat-ta2`: a row of the official Part 2. Part 2 covers rows 351 to 2771: chapter 2 (bones), chapter 3 (joints) and chapter 4 (muscular system). Rows before 351 and after 2771 are in other parts of TA2 and are not Part 2. Row 2259 prints only its number and no term, so it is left out and cannot be cited. Rows for variable structures start with a bracket in the official table, such as 2112; they are rows like any other.
- `ta2-z-anatomy`: a row of the Z-Anatomy table that has a plain numeric ID from 1 up and a name: 7,191 rows, numbered 1 to 7228 with gaps. Not citable: row 0, which is the table's label "Added terms" and not a term; 105 rows with a compound ID such as "911*18" or "1140*1"; and one named row with no ID. The table has rows outside Part 2 (1 to 350 and 2772 onward); they may come from other parts of the official TA2 or be Z-Anatomy's own additions, and the check does not say which. It lacks two rows that Part 2 prints (911 and 1140). A row only counts for the source that has it.
- The locator is the row number written as a plain number, with no leading zero or other text.

`ta2-row-index.json` holds both lists as ranges. The muscle chapter snapshot (2040 to 2687) must lie inside both. Within rows 351 to 2771 the table and Part 2 differ only in rows 911 and 1140 (in Part 2, missing from the table) and 2259 (empty in Part 2, missing from the table); the index records them.

## How the build fails

`pnpm check:muscles` runs `checkMuscles`; `pnpm build` runs it first, the content collection loader runs it again, and `pnpm verify` runs it as a step and runs its unit tests. It fails when:

- a record breaks the schema: a missing name, a name with no letter of its script (Cyrillic for Russian, Latin for Latin and English; marks, symbols and numerals do not count), a name without a source, a fact without a source, an unknown region, or any extra or misspelled field at any level (every object is strict);
- a cited source is not in `sources.json`, or a source lacks a licence or a real calendar date;
- a record is not in the approved list, is in another region than the approved one, or an approved muscle has no record (this catches a ligament or muscle part taken from TA2, and a region swap that keeps the counts);
- `ta2Id` is `null` on any record or `unresolved.json` entry except `added-puborectalis`, in draft as well;
- the records are not in the documented order: region order, then TA2 ID, with the entry without one last;
- a TA2 ID is unknown (not in the snapshot) or used twice, or an `id` does not match its TA2 ID;
- an English or Latin name, or its citation, differs from the TA2 row or its correction;
- a citation of the TA2 table or the official TA2 names a row that is not in the row index for that source (see "Which rows a fact may cite"), or a correction cites another muscle's row;
- the total (records plus `unresolved.json`) is not 242 or a region count differs from `expected-counts.json`.

`scripts/tests/muscles.test.mjs` shows each failure with a bad record. It also pins one SHA-256, because a script cannot tell whether a well-formed name is the right one. The hash covers, for every record in file order: `id`, all of `names` (each name's text and citation, and for the Russian name its TA98 code, printed Latin form, page, alternatives and note), and `addedBecause` (the reason and the source that justify a record that has no TA2 row, which is puborectalis). It does not cover `facts`, `region` or `ta2Id`, so adding a fact never changes it; the approved list pins the regions and the ID rule ties `ta2Id` to `id`. To change a name or that justification, check it against its source and update the hash in the same pull request.

The check is complete by default, so it also fails while `unresolved.json` has entries. `--draft` allows them while names are still being sourced. The content collection loader and the real-data unit test use the complete check.

## The approved list

`approved-muscles.json` is the reference that records are checked against. It was made once from `docs/research/05-coverage-gaps.md` section 2.1 (the counting rules) applied to the TA2 muscle chapter, with each muscle put in one of the 15 regions of section 2.2. Its counts equal the table in section 2.2 (242 in total); a unit test checks that and that every ID is in TA2. It is a separate file so that editing a record can never change it: a unit test pins its SHA-256, so changing it also means changing the test, which shows up in review.

Only a pull request with an independent review against research 05 may change it. Nobody changes it to make a failing check pass.

## Latin and English names

They come from the TA2 table in Z-Anatomy, which is kept as imported. All 241 were compared with the official TA2 publication (FIPAT, Part 2), Latin and English, brackets included. The table was wrong for 2421, 2486 and 2682 (words), and for 2596 (brackets); the official publication itself has a misprint in 2198. `ta2-corrections.json` holds the right names, each with a source and a reason.

TA2 prints a muscle that not everyone has in brackets, such as "(Musculus sternalis)". The records keep the brackets; a page that shows the name decides how to say it. The imported table keeps the brackets for 2300 but drops them for psoas minor (2596), where the official Part 2 prints "(Psoas minor)" in the Latin and English columns (checked on the rendered page). The two names of 2596 are therefore corrections that cite `fipat-ta2` row 2596. Across all 241 rows, 2300 and 2596 are the only names with brackets, and the bracket state of every Latin and English name agrees with the official text after those corrections. A unit test pins that list of bracketed names, so a new one has to be compared the same way. The Russian names drop brackets; see "Russian names".

TA2 prefers some new Latin forms, such as "Flexor superficialis digitorum". `names.ru.printedLatin` keeps the older TA98 form that Russian courses use ("M. flexor digitorum superficialis").

## Russian names

Russian names come from `kolesnikov-ta-ru`: the Russian edition of Terminologia Anatomica (editor Kolesnikov) as hosted by the Pirogov medical university (RSMU). It gives Latin, Russian and English terms with TA98 codes. It states no open licence, so only individual terms are cited, never long extracts. The PDF is kept outside the repository.

- A Russian name is stored as printed (the first letter's case may change). Its record also keeps the TA98 code, the Latin form printed in the source and the PDF page (`names.ru.ta98`, `printedLatin`, `page`). A second form in the source goes to `alt`. Where TA2 and TA98 differ and a match needed judgement, `note` says why.
- Transcription conventions, true for the whole source and not marked per record: terms printed in brackets are variants and the brackets are dropped; some TA98 code prefixes are blacked out or garbled in the scan, and those codes were read from the row order; code separators and the full stop after "M" in a printed Latin form are normalised.
- Three names come from another source, because the Russian list has no usable term: 2260 (no separate thoracic iliocostalis), 2682 (a misprint) and 2471 (the list prints only "Трехглавая мышца", which also names the calf muscle). Each needs a locator and a note in the record. Nobody translates a name by hand.
- The Russian column was read from page images, not from the OCR text layer. The author's two passes missed two errors (2517, 2471). An independent audit by Codex compared all 240 names from this list with the page images and found them.

## Not in scope

The facts themselves, the link from a record to a mesh, and the pages that show the data.
