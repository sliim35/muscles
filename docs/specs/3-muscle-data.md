# Muscle data (issue 3)

One stable record per muscle. The 3D model, lessons and quizzes read the same record and never keep their own copy of a name or an ID.

## Where it lives

| File | Owner | Content |
| --- | --- | --- |
| `src/data/muscles.json` | tool-builder | The records, one array, sorted by region order then TA2 ID |
| `src/data/unresolved.json` | tool-builder | Muscles that are counted but have no record because no Russian name with a source exists yet. Must be empty before the issue is done |
| `src/data/sources.json` | tool-builder | Every source a record may cite: ID, title, URL, date opened, licence |
| `src/data/ta2-muscle-chapter.json` | generated | TA2 rows 2040 to 2687 (ID, English, Latin) with commit and licence of the table |
| `src/data/expected-counts.json` | tool-builder | 242 in total and the count per region, from `docs/research/05-coverage-gaps.md` section 2.2 |
| `src/data/muscle-schema.mjs` | tool-builder | The record schema (zod) and `checkMuscles` |
| `src/content.config.ts` | tool-builder | Astro content collection `muscles`; its loader runs the whole-list check |

Other roles propose changes to the tool-builder, who is the only writer of these files.

`ta2-muscle-chapter.json` is made from the pinned, git-ignored `vendor-models/z-anatomy/4a317a3b/TA2.csv` by `pnpm data:ta2`. It checks the file's SHA-256 first. TA2 is CC BY-SA 4.0 (Z-Anatomy, commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`). Running it twice gives the same file. The committed snapshot lets CI check IDs without the ignored CSV.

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

- `names.la` and `names.en` must equal the TA2 row. `names.ru` is required and cites the source that was opened; see "Russian names".
- `region` is one of the 15 regions in `expected-counts.json`.
- `facts` is empty now. Later issues add origin, insertion, nerve, artery and action facts: `{ "id": "origin-1", "kind": "origin", "ru": "...", "en": "...", "sources": [{ "source": "...", "locator": "p. 12" }] }`. A fact must have at least one source. Fact IDs are unique inside a muscle and are never reused. Adding facts changes no existing ID.

## ID rules

- `id` is `ta2-<TA2 ID>`. It is written once and never changed, even if a name is corrected.
- An entry that has no TA2 row (puborectalis) has `ta2Id: null`, an `id` of the form `added-<slug>`, and `addedBecause` with a reason and a source. Its Latin and English names come from the Russian TA98 list, which prints both. Nothing else may use that form.
- Segmental and regional groups follow `docs/research/05-coverage-gaps.md` section 2.1: heads and parts are children and get no record.

## Sources

Registered sources: `ta2-z-anatomy` (Latin and English names) and `kolesnikov-ta-ru` (Russian names). Each entry in `sources.json` has an ID, title, URL, the date it was opened, and a licence. A record cites a source by ID with an optional locator (page, entry or item ID). Model memory is not a source.

## How the build fails

`pnpm check:muscles` runs `checkMuscles`; `pnpm build` runs it first, the content collection loader runs it again, and `pnpm verify` runs it as a step and runs its unit tests. It fails when:

- a record breaks the schema: a missing or empty Russian, English or Latin name, a name without a source, a fact without a source, an unknown region, extra fields;
- a cited source is not in `sources.json`, or a source lacks a licence or date;
- a TA2 ID is unknown (not in the snapshot) or used twice, or an `id` does not match its TA2 ID;
- an English or Latin name differs from TA2;
- the total (records plus `unresolved.json`) is not 242 or a region count differs from `expected-counts.json`.

`scripts/tests/muscles.test.mjs` shows each failure with a bad record.

`pnpm check:muscles:complete` also fails while `unresolved.json` has entries. Use it as the gate for closing issue 3; the plain check only warns, so work on other issues is not blocked while names are missing.

## Russian names

All Russian names come from one source, `kolesnikov-ta-ru`: the Russian edition of Terminologia Anatomica (editor Kolesnikov) as hosted by the Pirogov medical university (RSMU). It gives Latin, Russian and English terms with TA98 codes. It states no open licence, so only individual terms are cited, never long extracts. The PDF is kept outside the repository.

- A Russian name is stored as printed (the first letter's case may change). Its record also keeps the TA98 code, the Latin form printed in the source and the PDF page (`names.ru.ta98`, `printedLatin`, `page`). A second form in the source goes to `alt`. Where TA2 and TA98 differ and a match needed judgement, `note` says why.
- Terms the source prints in brackets are variants; the brackets are dropped.
- A term that exists in TA2 but has no usable Russian term in the source stays in `unresolved.json` with the reason. Nobody translates it by hand.
- The Russian column was read from page images, not from the OCR text layer, and checked in a second pass.

## Not in scope

The facts themselves, the link from a record to a mesh, and the pages that show the data.
