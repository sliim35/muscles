// Builds, once, every accepted form of every muscle. See docs/specs/12-answers.md.
import { makeNeighbours } from "./edit.ts";
import { readings } from "./fold.ts";

export type Lang = "ru" | "la" | "en";
export type Tag = "main" | "synonym";

/** The part of a muscle record the checker reads. The records in `src/data/` fit it. */
export interface MuscleRecord {
  id: string;
  names: {
    la: { text: string };
    en: { text: string };
    ru: {
      text: string;
      printedLatin?: string | undefined;
      alt?: readonly string[] | undefined;
    };
  };
}

/** One way a text names a muscle: the muscle (by position in the records), language and tag. */
export interface Hit {
  muscle: number;
  lang: Lang;
  tag: Tag;
}

interface Group {
  hits: Hit[];
  /** The ordered forms that have these words (for the sorted-words table). */
  keys: Set<string>;
}

export interface AnswerIndex {
  ids: string[];
  position: Map<string, number>;
  /** Words in order, joined by a space, to the hits. */
  exact: Map<string, Hit[]>;
  /** The same words sorted, to the hits and the ordered forms behind them. */
  sorted: Map<string, Group>;
  /** Every word of every form. */
  words: Set<string>;
  near: (word: string) => string[];
  /** Words that are the only difference between two forms of different muscles. */
  discriminators: Set<string>;
  /** The words of one letter, which a slip may leave out. */
  singles: string[];
  /** Word to the ordered forms that hold it. */
  postings: Map<string, string[]>;
  stats: { forms: number; keys: number; words: number };
}

function addHit(map: Map<string, Hit[]>, key: string, hit: Hit) {
  const list = map.get(key);
  if (!list) map.set(key, [hit]);
  else if (
    !list.some(
      (h) =>
        h.muscle === hit.muscle && h.lang === hit.lang && h.tag === hit.tag,
    )
  )
    list.push(hit);
}

/** The forms of a record: text, language, tag. */
export function formsOf(record: MuscleRecord): [string, Lang, Tag][] {
  const out: [string, Lang, Tag][] = [
    [record.names.la.text, "la", "main"],
    [record.names.en.text, "en", "main"],
    [record.names.ru.text, "ru", "main"],
  ];
  for (const part of (record.names.ru.printedLatin ?? "").split(";"))
    if (part.trim() !== "") out.push([part, "la", "synonym"]);
  for (const alt of record.names.ru.alt ?? []) out.push([alt, "ru", "synonym"]);
  return out;
}

export function buildIndex(records: readonly MuscleRecord[]): AnswerIndex {
  const exact = new Map<string, Hit[]>();
  const sortedHits = new Map<string, Hit[]>();
  const sortedKeys = new Map<string, Set<string>>();
  let forms = 0;
  records.forEach((record, muscle) => {
    for (const [text, lang, tag] of formsOf(record)) {
      forms++;
      for (const words of readings(text, true)) {
        const hit: Hit = { muscle, lang, tag };
        const key = words.join(" ");
        addHit(exact, key, hit);
        const sortedKey = [...words].sort().join(" ");
        addHit(sortedHits, sortedKey, hit);
        const keys = sortedKeys.get(sortedKey);
        if (keys) keys.add(key);
        else sortedKeys.set(sortedKey, new Set([key]));
      }
    }
  });
  const sorted = new Map<string, Group>();
  for (const [key, hits] of sortedHits)
    sorted.set(key, { hits, keys: sortedKeys.get(key) ?? new Set() });

  const words = new Set<string>();
  const postings = new Map<string, string[]>();
  const musclesOf = (key: string) =>
    new Set((exact.get(key) ?? []).map((h) => h.muscle));
  const groups = new Map<string, Map<string, Set<number>>>();
  const discriminators = new Set<string>();
  for (const key of exact.keys()) {
    const parts = key.split(" ");
    parts.forEach((word, i) => {
      words.add(word);
      const list = postings.get(word);
      if (list) list.push(key);
      else postings.set(word, [key]);
      if (parts.length > 1) {
        // The other words, in any order, as the checker also accepts another order.
        const rest = parts
          .filter((_, j) => j !== i)
          .sort()
          .join(" ");
        const group = groups.get(rest) ?? new Map<string, Set<number>>();
        groups.set(rest, group);
        const owners = group.get(word) ?? new Set<number>();
        group.set(word, owners);
        for (const m of musclesOf(key)) owners.add(m);
        const alone = sortedHits.get(rest);
        if (alone) {
          const both = new Set([
            ...musclesOf(key),
            ...alone.map((h) => h.muscle),
          ]);
          if (both.size > 1) discriminators.add(word);
        }
      }
    });
  }
  for (const group of groups.values()) {
    if (group.size < 2) continue;
    const owners = new Set<number>();
    for (const set of group.values()) for (const m of set) owners.add(m);
    if (owners.size > 1)
      for (const word of group.keys()) discriminators.add(word);
  }

  return {
    ids: records.map((r) => r.id),
    position: new Map(records.map((r, i) => [r.id, i])),
    exact,
    sorted,
    words,
    near: makeNeighbours(words),
    discriminators,
    singles: [...words].filter((w) => [...w].length === 1),
    postings,
    stats: { forms, keys: exact.size, words: words.size },
  };
}
