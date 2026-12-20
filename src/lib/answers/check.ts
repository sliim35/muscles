// Decides what a typed answer names. See docs/specs/12-answers.md.
import { withinOneEdit } from "./edit.ts";
import {
  DOUBLED_SHORT_GENERICS,
  FUZZY_GENERICS,
  MAX_TEXT_LENGTH,
  readings,
} from "./fold.ts";
import type { AnswerIndex, Hit, Lang } from "./index.ts";

/** A repair is tried only when the typed answer and the repaired one have at least this many letters. */
export const MIN_REPAIRED_LETTERS = 4;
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
  stage: "exact" | "typo" | "ambiguous" | "none";
  /** The words were in another order than a listed form. */
  reordered: boolean;
  /** For `ambiguous`: why. */
  reason?: "typo-fits-several" | "order-fits-several";
  /** Muscles named, in the order of the records. */
  ids: string[];
  hits: Hit[];
}

const NONE: Identified = { stage: "none", reordered: false, ids: [], hits: [] };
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
  stage: "exact" | "typo",
  hits: Hit[],
  reordered: boolean,
): Identified {
  return { stage, reordered, ids: idsOf(index, hits), hits };
}

/**
 * The readings of a typed text, made once per answer. At most two, and none for a text that is
 * too long or has too many words.
 */
export function prepare(text: string): string[][] {
  if (text.length > MAX_TEXT_LENGTH) return [];
  return readings(text, false);
}

interface Looked {
  hits: Hit[];
  reordered: boolean;
  /** The same words in this order name several muscles that no listed form names together. */
  several: boolean;
}

/** The muscles a list of words names, in its own order or in another. */
function lookup(index: AnswerIndex, words: string[]): Looked | null {
  const exact = index.exact.get(words.join(" "));
  if (exact) return { hits: exact, reordered: false, several: false };
  const group = index.sorted.get([...words].sort().join(" "));
  if (!group) return null;
  const muscles = new Set(group.hits.map((h) => h.muscle));
  // Several muscles are fine when one ordered form names them all (a shared name).
  const shared = [...group.keys].some((k) => {
    const named = new Set((index.exact.get(k) ?? []).map((h) => h.muscle));
    return [...muscles].every((m) => named.has(m));
  });
  return {
    hits: group.hits,
    reordered: true,
    several: muscles.size > 1 && !shared,
  };
}

function letters(words: string[]): number {
  return words.join("").replace(/\P{L}/gu, "").length;
}

/**
 * A typed hyphen the listed form does not have ("crico-arytenoideus posterio", "sterno-cleido-mastiod"):
 * the reading that joins the hyphen parts is repaired too, when it has one unknown word, and only
 * in a part of it that is not a word of the names. A hyphen therefore cannot hide a known word:
 * "Луковично-зубчатая" has no unknown part, so "зубчатая" is not read as "губчатая".
 */
function joinedRepairs(
  index: AnswerIndex,
  split: string[],
  joined: string[],
): string[][] {
  const unknown = joined.flatMap((w, i) => (index.words.has(w) ? [] : [i]));
  if (unknown.length !== 1) return [];
  const at = unknown[0] as number;
  const word = joined[at] as string;
  if (!/^\p{L}+$/u.test(word)) return [];
  // The parts of the unknown word: the split words that make it, in order.
  let start = 0;
  for (let k = 0; k < at; k++) {
    let len = 0;
    while (len < (joined[k] as string).length && start < split.length)
      len += (split[start++] as string).length;
    if (len !== (joined[k] as string).length) return [];
  }
  const parts: string[] = [];
  for (let len = 0; len < word.length && start < split.length; )
    len += (parts[parts.push(split[start++] as string) - 1] as string).length;
  if (parts.join("") !== word) return [];
  const out: string[][] = [];
  parts.forEach((part, q) => {
    if (index.words.has(part)) return;
    const before = parts.slice(0, q).join("");
    const after = parts.slice(q + 1).join("");
    for (const c of index.near(word))
      if (
        c.startsWith(before) &&
        c.endsWith(after) &&
        c.length >= before.length + after.length &&
        withinOneEdit(part, c.slice(before.length, c.length - after.length))
      )
        out.push(joined.map((w, j) => (j === at ? c : w)));
  });
  return out;
}

/** Which muscles a prepared text names. */
function identifyPrepared(
  index: AnswerIndex,
  variants: string[][],
): Identified {
  if (variants.length === 0) return NONE;

  const looked = variants
    .map((w) => lookup(index, w))
    .filter((l) => l !== null);
  const direct = looked.filter((l) => !l.reordered);
  if (direct.length > 0)
    return found(index, "exact", union(direct.map((l) => l.hits)), false);
  if (looked.length > 0) {
    const fine = looked.filter((l) => !l.several);
    if (fine.length > 0)
      return found(index, "exact", union(fine.map((l) => l.hits)), true);
    const hits = union(looked.map((l) => l.hits));
    return {
      stage: "ambiguous",
      reordered: true,
      reason: "order-fits-several",
      ids: idsOf(index, hits),
      hits,
    };
  }

  // A typo is repaired on the reading that keeps every hyphen part as a word, so a hyphen cannot
  // hide a known word. One word is not a word of any name: try every one-letter repair of it
  // and look at the whole answer each repair gives. With no unknown word, try a missing
  // one-letter word.
  const reached: Looked[] = [];
  const reach = (next: string[]) => {
    if (letters(next) < MIN_REPAIRED_LETTERS) return;
    const l = lookup(index, next);
    if (l) reached.push(l);
  };
  const unknownOf = (ws: string[]) => {
    const out: number[] = [];
    ws.forEach((w, i) => {
      if (!index.words.has(w)) out.push(i);
    });
    return out;
  };
  const words = variants[0] as string[];
  const unknown = unknownOf(words);
  if (letters(words) >= MIN_REPAIRED_LETTERS) {
    if (unknown.length === 1) {
      const i = unknown[0] as number;
      const typed = words[i] as string;
      // Only letters are repaired: a digit or a sign is not a slip of a letter.
      if (/^\p{L}+$/u.test(typed)) {
        for (const c of index.near(typed))
          reach(words.map((w, j) => (j === i ? c : w)));
        if (
          words.length > 1 &&
          (FUZZY_GENERICS.some((g) => withinOneEdit(typed, g)) ||
            DOUBLED_SHORT_GENERICS.has(typed))
        )
          reach(words.filter((_, j) => j !== i));
      }
    } else if (unknown.length === 0) {
      for (const one of index.singles)
        for (let p = 0; p <= words.length; p++)
          reach([...words.slice(0, p), one, ...words.slice(p)]);
    }
  }
  if (variants[1] && letters(words) >= MIN_REPAIRED_LETTERS)
    for (const next of joinedRepairs(index, words, variants[1])) reach(next);
  if (reached.length === 0) return NONE;
  const hits = union(reached.map((l) => l.hits));
  const ids = idsOf(index, hits);
  const onlyOne = reached.length === 1 && !(reached[0] as Looked).several;
  if (onlyOne || (ids.length === 1 && reached.every((l) => !l.several)))
    return found(
      index,
      "typo",
      hits,
      reached.every((l) => l.reordered),
    );
  return {
    stage: "ambiguous",
    reordered: false,
    reason: "typo-fits-several",
    ids,
    hits,
  };
}

/** Which muscles a text names, with no asked muscle. */
export function identify(index: AnswerIndex, text: string): Identified {
  return identifyPrepared(index, prepare(text));
}

/** The muscles whose forms hold all the typed words, and the typed words are only part of them. */
function part(index: AnswerIndex, variants: string[][]): string[] {
  for (const words of variants) {
    const typed = new Set(words);
    // A word said twice is not a part of a name.
    if (typed.size !== words.length) continue;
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
  const variants = prepare(text);
  const named = identifyPrepared(index, variants);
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
      reordered: named.reordered,
    };
  }
  const ids = part(index, variants);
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
