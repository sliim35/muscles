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

/** One reference to a registered source. `locator` says where in it (page, entry, item ID). */
const sourceRef = z.object({
  source: z.string().regex(/^[a-z0-9-]+$/),
  locator: text.optional(),
});

/** A name in one language and the source it was taken from. */
const name = z.object({ text, source: sourceRef });

export const RU_LIST = "kolesnikov-ta-ru";

/**
 * The Russian name, as printed beside `printedLatin`. Names come from the Russian TA98 list, with
 * its PDF page. A name from another source needs a locator there and a note saying why.
 */
const ruName = name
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
const fact = z.object({
  id: z.string().regex(/^[a-z]+-[0-9]+$/),
  kind: z.enum(FACT_KINDS),
  ru: text,
  en: text,
  sources: z.array(sourceRef).min(1),
});

export const sourceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: text,
  url: z.string().url(),
  accessed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  licence: text,
  note: text.optional(),
});

export const muscleSchema = z
  .object({
    id: z.string().regex(/^(ta2-\d{4}|added-[a-z-]+)$/),
    ta2Id: z.number().int().positive().nullable(),
    region: z.enum(REGIONS),
    names: z.object({ la: name, en: name, ru: ruName }).strict(),
    // Why an entry has no TA2 row. Required exactly when ta2Id is null.
    addedBecause: z.object({ reason: text, source: sourceRef }).optional(),
    facts: z.array(fact).default([]),
  })
  .strict()
  .superRefine((m, ctx) => {
    if (m.ta2Id === null && !m.addedBecause)
      ctx.addIssue({
        code: "custom",
        message: "no TA2 ID: addedBecause is required",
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

/**
 * Check the whole list. Returns a list of problems; an empty list means it passes.
 * @param {{muscles: unknown[], sources: unknown[], ta2: {id: number, en: string, la: string}[],
 *          expected: {total: number, regions: Record<string, number>},
 *          unresolved?: unknown[], requireComplete?: boolean}} input
 *   `unresolved` lists muscles still waiting for a sourced name. They count towards the totals,
 *   but with `requireComplete` any entry in it is a failure.
 */
export function checkMuscles({
  muscles,
  sources,
  ta2,
  expected,
  unresolved = [],
  requireComplete = false,
}) {
  const problems = [];
  const add = (where, msg) => problems.push(`${where}: ${msg}`);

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

    const refs = [
      m.names.la.source,
      m.names.en.source,
      m.names.ru.source,
      ...(m.addedBecause ? [m.addedBecause.source] : []),
      ...m.facts.flatMap((f) => f.sources),
    ];
    for (const ref of refs)
      if (!sourceIds.has(ref.source))
        add(label, `unknown source ${ref.source}`);

    if (m.ta2Id !== null) {
      if (seenTa2.has(m.ta2Id)) add(label, `duplicate TA2 ID ${m.ta2Id}`);
      seenTa2.add(m.ta2Id);
      const row = ta2ById.get(m.ta2Id);
      if (!row) add(label, `unknown TA2 ID ${m.ta2Id}`);
      else {
        if (m.names.en.text !== row.en)
          add(
            label,
            `English name differs from TA2: "${m.names.en.text}" vs "${row.en}"`,
          );
        if (m.names.la.text !== row.la)
          add(
            label,
            `Latin name differs from TA2: "${m.names.la.text}" vs "${row.la}"`,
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
    if (u.ta2Id !== null) {
      if (!ta2ById.has(u.ta2Id)) add(label, `unknown TA2 ID ${u.ta2Id}`);
      if (seenTa2.has(u.ta2Id)) add(label, `duplicate TA2 ID ${u.ta2Id}`);
      seenTa2.add(u.ta2Id);
      if (u.id !== `ta2-${u.ta2Id}`) add(label, `id must be ta2-${u.ta2Id}`);
    }
    regionCount[u.region]++;
    if (requireComplete) add(label, `no sourced Russian name yet: ${u.reason}`);
  }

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

function flatten(error) {
  return error.issues
    .map((i) => `${i.path.join(".") || "(record)"} ${i.message}`)
    .join("; ");
}
