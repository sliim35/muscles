// The shape of one muscle record and the checks that run over the whole list.
// Plain .mjs so that Astro (content.config.ts), `node --test` and the check script share one copy.
import { z } from "astro/zod";

export const REGIONS = [
  "head-eye",
  "head-face-scalp",
  "head-middle-ear",
  "head-chewing",
  "head-tongue",
  "head-soft-palate",
  "neck",
  "pharynx",
  "larynx",
  "back",
  "thorax",
  "abdominal-wall",
  "pelvic-floor-perineum",
  "upper-limb",
  "lower-limb",
];

export const FACT_KINDS = ["origin", "insertion", "nerve", "artery", "action"];

const text = z.string().trim().min(1);

/** A name must hold a letter of its own script; marks, symbols and numerals do not count. */
const named = (script) =>
  z
    .string()
    .trim()
    .refine((t) => new RegExp(`(?=\\p{L})\\p{Script=${script}}`, "u").test(t), {
      message: `needs a ${script} letter`,
    });

/** One reference to a registered source. `locator` says where in it (page, entry, item ID). */
const sourceRef = z
  .object({
    source: z.string().regex(/^[a-z0-9-]+$/),
    locator: text.optional(),
  })
  .strict();

/** A name in one language and the source it was taken from. */
const name = (script) =>
  z.strictObject({ text: named(script), source: sourceRef });

export const RU_LIST = "kolesnikov-ta-ru";
export const TA2_SOURCE = "ta2-z-anatomy";
export const TA2_OFFICIAL = "fipat-ta2";
export const PUBORECTALIS = "added-puborectalis";

/**
 * The Russian name, as printed beside `printedLatin`. Names come from the Russian TA98 list, with
 * its PDF page. A name from another source needs a locator there and a note saying why.
 */
const ruName = name("Cyrillic")
  .extend({
    ta98: z.string().regex(/^A\d\d\.\d\.\d\d\.\d{3}$/),
    printedLatin: text,
    page: z.number().int().positive().optional(),
    alt: z.array(text).optional(),
    note: text.optional(),
  })
  .superRefine((ru, ctx) => {
    const need = (ok, path, message) => {
      if (!ok) ctx.addIssue({ code: "custom", path, message });
    };
    if (ru.source.source === RU_LIST) {
      need(ru.page, ["page"], "is required for the Russian TA98 list");
      return;
    }
    need(
      ru.source.locator,
      ["source", "locator"],
      "is required for another source",
    );
    need(ru.note, ["note"], "is required for another source");
  });

/** One fact. It always names a source; there is no way to write a fact without one. */
const fact = z.strictObject({
  id: z.string().regex(/^[a-z]+-[0-9]+$/),
  kind: z.enum(FACT_KINDS),
  ru: text,
  en: text,
  sources: z.array(sourceRef).min(1),
});

const isDate = (d) => {
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(d);
};

export const sourceSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: text,
  url: z.string().url(),
  accessed: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(isDate, { message: "is not a real calendar date" }),
  licence: text,
  note: text.optional(),
});

export const muscleSchema = z
  .object({
    id: z.string().regex(/^(ta2-\d{4}|added-[a-z-]+)$/),
    ta2Id: z.number().int().positive().nullable(),
    region: z.enum(REGIONS),
    names: z.strictObject({ la: name("Latin"), en: name("Latin"), ru: ruName }),
    // Why an entry has no TA2 row. Required exactly when ta2Id is null.
    addedBecause: z
      .strictObject({ reason: text, source: sourceRef })
      .optional(),
    facts: z.array(fact).default([]),
  })
  .strict()
  .superRefine((m, ctx) => {
    if (m.ta2Id === null && !m.addedBecause)
      ctx.addIssue({
        code: "custom",
        message: "no TA2 ID: addedBecause is required",
      });
    if (m.ta2Id === null && m.id !== PUBORECTALIS)
      ctx.addIssue({
        code: "custom",
        message: `ta2Id: null is only allowed for ${PUBORECTALIS}`,
      });
    if (m.ta2Id !== null && m.addedBecause)
      ctx.addIssue({
        code: "custom",
        message: "addedBecause only for entries without a TA2 ID",
      });
    if (m.ta2Id !== null && m.id !== `ta2-${m.ta2Id}`)
      ctx.addIssue({ code: "custom", message: `id must be ta2-${m.ta2Id}` });
    const seen = new Set();
    for (const f of m.facts) {
      if (seen.has(f.id))
        ctx.addIssue({ code: "custom", message: `duplicate fact id ${f.id}` });
      seen.add(f.id);
    }
  });

/** A muscle that is counted but has no record yet because a name has no source. */
export const unresolvedSchema = z
  .object({
    id: z.string().regex(/^(ta2-\d{4}|added-[a-z-]+)$/),
    ta2Id: z.number().int().positive().nullable(),
    region: z.enum(REGIONS),
    en: text.optional(),
    la: text.optional(),
    reason: text,
  })
  .strict();

/** A sourced correction of one name in the TA2 table, which stays as it was imported. */
export const correctionSchema = z.strictObject({
  ta2Id: z.number().int().positive(),
  lang: z.enum(["la", "en"]),
  text: named("Latin"),
  source: sourceRef.extend({ locator: text }),
  reason: text,
});

/** Row numbers as sorted, separate [from, to] ranges. */
const rangesSchema = z
  .array(z.tuple([z.number().int().min(0), z.number().int().min(0)]))
  .superRefine((ranges, ctx) => {
    let before = -1;
    for (const [from, to] of ranges) {
      if (from > to || from <= before)
        ctx.addIssue({
          code: "custom",
          message: `range ${from}-${to} is backwards, overlaps or is out of order`,
        });
      before = to;
    }
  });

const inRanges = (ranges, n) =>
  ranges.some(([from, to]) => n >= from && n <= to);

/**
 * Check the whole list. Returns a list of problems; an empty list means it passes.
 * @param {{muscles: unknown[], sources: unknown[], ta2: {id: number, en: string, la: string}[],
 *          expected: {total: number, regions: Record<string, number>},
 *          approved: {id: string, region: string}[], corrections: unknown[],
 *          unresolved?: unknown[], requireComplete?: boolean,
 *          rowIndex: {official: number[][], zAnatomy: number[][]}}} input
 *   `rowIndex` lists, as [from, to] ranges, the TA2 rows that exist in the official Part 2 and in
 *   the Z-Anatomy table (`src/data/ta2-row-index.json`). A fact may cite any of them;
 *   a name or correction that cites TA2 must cite its own row. `approved` is the reviewed reference list of muscles and their regions. `unresolved` lists
 *   muscles still waiting for a sourced name; they count towards the totals, but any entry in it
 *   is a failure unless `requireComplete` is false (drafting only).
 */
export function checkMuscles({
  muscles,
  sources,
  ta2,
  expected,
  approved,
  corrections,
  unresolved = [],
  requireComplete = true,
  rowIndex,
}) {
  const problems = [];
  const add = (where, msg) => problems.push(`${where}: ${msg}`);

  const index = z
    .strictObject({ official: rangesSchema, zAnatomy: rangesSchema })
    .safeParse(rowIndex);
  if (!index.success)
    throw new Error(
      `row index is missing or malformed: ${flatten(index.error)}`,
    );
  const rows = index.data;
  const citedRowExists = (source, locator) =>
    /^(0|[1-9]\d*)$/.test(locator ?? "") &&
    inRanges(
      source === TA2_SOURCE ? rows.zAnatomy : rows.official,
      Number(locator),
    );
  for (const r of ta2) {
    if (!inRanges(rows.official, r.id))
      add(
        "row index",
        `snapshot row ${r.id} is not in the official Part 2 index`,
      );
    if (!inRanges(rows.zAnatomy, r.id))
      add("row index", `snapshot row ${r.id} is not in the Z-Anatomy index`);
  }

  const sourceIds = new Set();
  for (const [i, s] of sources.entries()) {
    const r = sourceSchema.safeParse(s);
    if (!r.success) {
      add(`source[${i}]`, flatten(r.error));
      continue;
    }
    if (sourceIds.has(r.data.id))
      add(`source ${r.data.id}`, "duplicate source id");
    sourceIds.add(r.data.id);
  }

  const ta2ById = new Map(ta2.map((r) => [r.id, r]));
  const corrected = new Map();
  for (const [i, raw] of corrections.entries()) {
    const label = `correction[${i}]`;
    const r = correctionSchema.safeParse(raw);
    if (!r.success) {
      add(label, flatten(r.error));
      continue;
    }
    const c = r.data;
    const key = `${c.ta2Id} ${c.lang}`;
    if (corrected.has(key)) add(label, `duplicate correction ${key}`);
    if (!ta2ById.has(c.ta2Id)) add(label, `unknown TA2 ID ${c.ta2Id}`);
    if (!sourceIds.has(c.source.source))
      add(label, `unknown source ${c.source.source}`);
    if (
      [TA2_SOURCE, TA2_OFFICIAL].includes(c.source.source) &&
      c.source.locator !== String(c.ta2Id)
    )
      add(label, `must cite TA2 row ${c.ta2Id}`);
    corrected.set(key, c);
  }

  const seenIds = new Set();
  const seenTa2 = new Set();
  const regionCount = Object.fromEntries(REGIONS.map((r) => [r, 0]));

  for (const [i, raw] of muscles.entries()) {
    const label = `muscle[${i}] ${raw?.id ?? "?"}`;
    const r = muscleSchema.safeParse(raw);
    if (!r.success) {
      add(label, flatten(r.error));
      continue;
    }
    const m = r.data;
    if (seenIds.has(m.id)) add(label, "duplicate id");
    seenIds.add(m.id);
    regionCount[m.region]++;

    // Only a fact may cite any row of a TA2 table. A name cites its own row (checked below) or
    // another source; an entry without a TA2 row, and every Russian name, cites no TA2 table.
    const isTa2 = (ref) => [TA2_SOURCE, TA2_OFFICIAL].includes(ref.source);
    const named = [
      ["names.ru", m.names.ru.source, true],
      ["names.la", m.names.la.source, m.ta2Id === null],
      ["names.en", m.names.en.source, m.ta2Id === null],
      ...(m.addedBecause
        ? [["addedBecause", m.addedBecause.source, true]]
        : []),
    ];
    for (const [where, ref, noTa2] of named) {
      if (!sourceIds.has(ref.source))
        add(label, `unknown source ${ref.source}`);
      if (noTa2 && isTa2(ref))
        add(label, `${where} must not cite a TA2 table (${ref.source})`);
    }
    for (const ref of m.facts.flatMap((f) => f.sources)) {
      if (!sourceIds.has(ref.source))
        add(label, `unknown source ${ref.source}`);
      if (isTa2(ref) && !citedRowExists(ref.source, ref.locator))
        add(label, `no TA2 row ${ref.locator}`);
    }
    if (m.ta2Id !== null) {
      if (seenTa2.has(m.ta2Id)) add(label, `duplicate TA2 ID ${m.ta2Id}`);
      seenTa2.add(m.ta2Id);
      const row = ta2ById.get(m.ta2Id);
      if (!row) add(label, `unknown TA2 ID ${m.ta2Id}`);
      else
        for (const [lang, language] of [
          ["la", "Latin"],
          ["en", "English"],
        ]) {
          const { text, source } = m.names[lang];
          const want = corrected.get(`${m.ta2Id} ${lang}`) ?? {
            text: row[lang],
            source: { source: TA2_SOURCE, locator: String(m.ta2Id) },
          };
          if (text !== want.text)
            add(label, `${language} name "${text}" must be "${want.text}"`);
          if (
            source.source !== want.source.source ||
            source.locator !== want.source.locator
          )
            add(
              label,
              `names.${lang} must cite ${want.source.source} ${want.source.locator}`,
            );
        }
    }
  }

  for (const [i, raw] of unresolved.entries()) {
    const label = `unresolved[${i}] ${raw?.id ?? "?"}`;
    const r = unresolvedSchema.safeParse(raw);
    if (!r.success) {
      add(label, flatten(r.error));
      continue;
    }
    const u = r.data;
    if (seenIds.has(u.id)) add(label, "also has a record or is listed twice");
    seenIds.add(u.id);
    if (u.ta2Id === null && u.id !== PUBORECTALIS)
      add(label, `ta2Id: null is only allowed for ${PUBORECTALIS}`);
    if (u.ta2Id !== null) {
      if (!ta2ById.has(u.ta2Id)) add(label, `unknown TA2 ID ${u.ta2Id}`);
      if (seenTa2.has(u.ta2Id)) add(label, `duplicate TA2 ID ${u.ta2Id}`);
      seenTa2.add(u.ta2Id);
      if (u.id !== `ta2-${u.ta2Id}`) add(label, `id must be ta2-${u.ta2Id}`);
    }
    regionCount[u.region]++;
    if (requireComplete) add(label, `no sourced Russian name yet: ${u.reason}`);
  }

  const approvedRegion = new Map(approved.map((a) => [a.id, a.region]));
  const have = new Map();
  for (const m of muscles) have.set(m?.id, m?.region);
  for (const u of unresolved) have.set(u?.id, u?.region);
  for (const [id, region] of have) {
    if (!approvedRegion.has(id)) add(id, "is not an approved muscle");
    else if (approvedRegion.get(id) !== region)
      add(id, `is in ${region}, approved region is ${approvedRegion.get(id)}`);
  }
  for (const id of approvedRegion.keys())
    if (!have.has(id)) add(id, `approved muscle ${id} has no record`);

  const order = [...muscles].sort(byOrder);
  if (order.some((m, i) => m !== muscles[i]))
    add(
      "order",
      "records are not in the documented order (region, then TA2 ID)",
    );

  const counted = muscles.length + unresolved.length;
  if (counted !== expected.total)
    add("total", `${counted} entries, expected ${expected.total}`);
  for (const [region, n] of Object.entries(expected.regions))
    if (regionCount[region] !== n)
      add(`region ${region}`, `${regionCount[region]} entries, expected ${n}`);
  for (const region of REGIONS)
    if (!(region in expected.regions))
      add(`region ${region}`, "no expected count");
  return problems;
}

/** The documented order: region order, then TA2 ID, with the entry without one last. */
function byOrder(a, b) {
  const r = REGIONS.indexOf(a?.region) - REGIONS.indexOf(b?.region);
  if (r) return r;
  return (a?.ta2Id ?? Infinity) - (b?.ta2Id ?? Infinity) || 0;
}

function flatten(error) {
  return error.issues
    .map((i) => `${i.path.join(".") || "(record)"} ${i.message}`)
    .join("; ");
}
