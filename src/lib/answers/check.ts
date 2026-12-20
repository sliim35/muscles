// Decides what a typed answer names. See docs/specs/12-answers.md.

import { withinOneEdit } from "./edit.ts";
import {
  FUZZY_GENERICS,
  MAX_TEXT_LENGTH,
  MAX_WORDS,
  readings,
} from "./fold.ts";
import type { AnswerIndex, Hit, Lang } from "./index.ts";

/** A word must be this long to be repaired after a typo. */
export const MIN_REPAIRED_WORD = 5;
/** A single word is a part of a name only from this length... */
export const MIN_PART_WORD = 4;
/** ...and only when it appears in the names of no more than this many muscles. */
export const MAX_PART_MUSCLES = 4;

export type How = "main" | "synonym" | "typo";

export type Result =
  | {
      kind: "right";
      how: How;
      lang: Lang;
      langs: Lang[];
      reordered: boolean;
    }
  | {
      kind: "nearly";
      reason:
        | "shared-name"
        | "typo-fits-several"
        | "order-fits-several"
        | "part-of-name"
        | "part-fits-several";
      ids: string[];
      how?: How;
      lang?: Lang;
      langs?: Lang[];
    }
  | { kind: "other"; ids: string[]; how: How; lang: Lang; langs: Lang[] }
  | { kind: "unrecognised"; text: string };

export type Grade = "right" | "nearly" | "wrong";

export interface Identified {
  stage: "exact" | "order" | "typo" | "ambiguous" | "none";
  /** For `ambiguous`: why. */
  reason?: "typo-fits-several" | "order-fits-several";
  /** Muscles named, in the order of the records. */
  ids: string[];
  hits: Hit[];
}

const NONE: Identified = { stage: "none", ids: [], hits: [] };
const LANG_ORDER: Lang[] = ["ru", "la", "en"];

function union(lists: Hit[][]): Hit[] {
  const out: Hit[] = [];
  for (const list of lists)
    for (const h of list)
      if (
        !out.some(
          (o) => o.muscle === h.muscle && o.lang === h.lang && o.tag === h.tag,
        )
      )
        out.push(h);
  return out;
}

function idsOf(index: AnswerIndex, hits: Hit[]): string[] {
  return [...new Set(hits.map((h) => h.muscle))]
    .sort((a, b) => a - b)
    .map((m) => index.ids[m] as string);
}

function langsOf(hits: Hit[]): Lang[] {
  return LANG_ORDER.filter((l) => hits.some((h) => h.lang === l));
}

function found(
  index: AnswerIndex,
  stage: "exact" | "order" | "typo",
  hits: Hit[],
): Identified {
  return { stage, ids: idsOf(index, hits), hits };
}

function prepare(text: string): string[][] {
  if (text.length > MAX_TEXT_LENGTH) return [];
  return readings(text, false).filter((w) => w.length <= MAX_WORDS);
}

/** Which muscles a text names, with no asked muscle. */
export function identify(index: AnswerIndex, text: string): Identified {
  const variants = prepare(text);
  if (variants.length === 0) return NONE;

  const exact = union(variants.map((w) => index.exact.get(w.join(" ")) ?? []));
  if (exact.length > 0) return found(index, "exact", exact);

  const groups = variants
    .map((w) => index.sorted.get([...w].sort().join(" ")))
    .filter((g) => g !== undefined);
  if (groups.length > 0) {
    const hits = union(groups.map((g) => g.hits));
    const muscles = new Set(hits.map((h) => h.muscle));
    // Several muscles are fine when one ordered form names them all (a shared name).
    const shared = groups.every((g) =>
      [...g.keys].some((k) => {
        const named = new Set((index.exact.get(k) ?? []).map((h) => h.muscle));
        return [...muscles].every((m) => named.has(m));
      }),
    );
    if (muscles.size > 1 && !shared)
      return {
        stage: "ambiguous",
        reason: "order-fits-several",
        ids: idsOf(index, hits),
        hits,
      };
    return found(index, "order", hits);
  }

  const accepted: Hit[][] = [];
  const reached: Hit[][] = [];
  for (const words of variants) {
    const unknown = words
      .map((w, i) => (index.words.has(w) ? -1 : i))
      .filter((i) => i >= 0);
    if (unknown.length !== 1) continue;
    const i = unknown[0] as number;
    const typed = words[i] as string;
    const candidates: (string | null)[] = index.near(typed);
    if (FUZZY_GENERICS.some((g) => withinOneEdit(typed, g)) && words.length > 1)
      candidates.push(null);
    const lookups = candidates.map((c) => {
      const next =
        c === null
          ? words.filter((_, j) => j !== i)
          : words.map((w, j) => (j === i ? c : w));
      return index.exact.get(next.join(" ")) ?? [];
    });
    const longEnough = candidates.every(
      (c) => c === null || c.length >= MIN_REPAIRED_WORD,
    );
    if (candidates.length === 1 && longEnough)
      accepted.push(lookups[0] as Hit[]);
    else if (candidates.length > 1) reached.push(...lookups);
  }
  const typo = union(accepted);
  if (typo.length > 0) return found(index, "typo", typo);
  const several = union(reached);
  if (several.length > 0)
    return {
      stage: "ambiguous",
      reason: "typo-fits-several",
      ids: idsOf(index, several),
      hits: several,
    };
  return NONE;
}

/** The muscles whose forms hold all the typed words, and the typed words are only part of them. */
function part(index: AnswerIndex, text: string): string[] {
  for (const words of prepare(text)) {
    const typed = new Set(words);
    if (typed.size === 0 || ![...typed].every((w) => index.words.has(w)))
      continue;
    const [only] = typed.size === 1 ? [...typed] : [undefined];
    if (only !== undefined) {
      const owners = new Set<number>();
      for (const key of index.postings.get(only) ?? [])
        for (const h of index.exact.get(key) ?? []) owners.add(h.muscle);
      if (only.length < MIN_PART_WORD || owners.size > MAX_PART_MUSCLES)
        continue;
    }
    const rarest = [...typed].sort(
      (a, b) =>
        (index.postings.get(a)?.length ?? 0) -
        (index.postings.get(b)?.length ?? 0),
    )[0] as string;
    const hits: Hit[] = [];
    for (const key of index.postings.get(rarest) ?? []) {
      const parts = new Set(key.split(" "));
      if (parts.size > typed.size && [...typed].every((w) => parts.has(w)))
        hits.push(...(index.exact.get(key) ?? []));
    }
    if (hits.length > 0) return idsOf(index, hits);
  }
  return [];
}

function how(stage: Identified["stage"], hits: Hit[]): How {
  if (stage === "typo") return "typo";
  return hits.some((h) => h.tag === "main") ? "main" : "synonym";
}

/** Compares a typed text with the asked muscle. */
export function checkAnswer(
  index: AnswerIndex,
  askedId: string,
  text: string,
): Result {
  if (!index.position.has(askedId))
    throw new RangeError(`unknown muscle ${askedId}`);
  const named = identify(index, text);
  const asked = named.ids.includes(askedId);
  if (named.stage === "ambiguous") {
    if (asked && named.reason)
      return { kind: "nearly", reason: named.reason, ids: named.ids };
    return { kind: "unrecognised", text };
  }
  if (named.stage !== "none") {
    const langs = langsOf(named.hits);
    const lang = langs[0] as Lang;
    const h = how(named.stage, named.hits);
    if (!asked) return { kind: "other", ids: named.ids, how: h, lang, langs };
    if (named.ids.length > 1)
      return {
        kind: "nearly",
        reason: "shared-name",
        ids: named.ids,
        how: h,
        lang,
        langs,
      };
    const own = named.hits.filter((x) => index.ids[x.muscle] === askedId);
    const ownLangs = langsOf(own);
    return {
      kind: "right",
      how: how(named.stage, own),
      lang: ownLangs[0] as Lang,
      langs: ownLangs,
      reordered: named.stage === "order",
    };
  }
  const ids = part(index, text);
  if (ids.includes(askedId))
    return {
      kind: "nearly",
      reason: ids.length > 1 ? "part-fits-several" : "part-of-name",
      ids,
    };
  return { kind: "unrecognised", text };
}

/** The grade of issue 11. "Unknown" is set by the screen and never comes from here. */
export function gradeOf(result: Result): Grade {
  if (result.kind === "right") return "right";
  if (result.kind === "nearly") return "nearly";
  return "wrong";
}
