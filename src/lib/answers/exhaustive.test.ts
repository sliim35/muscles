// Tests over the real 242 records. The expected forms come straight from the raw records, not
// from the code under test, and every grade comes from `checkAnswer` and `gradeOf`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadAll } from "../../data/load.mjs";
import {
  checkAnswer,
  gradeOf,
  identify,
  prepare,
  type Result,
} from "./check.ts";
import { withinOneEdit } from "./edit.ts";
import { skeleton } from "./fold.ts";
import { buildIndex, type MuscleRecord } from "./index.ts";

const records = loadAll().muscles as MuscleRecord[];
const started = performance.now();
const index = buildIndex(records);
const buildMs = performance.now() - started;
const idOf = (ta2: number) => `ta2-${ta2}`;

type Lang = "ru" | "la" | "en";
type Source = "main" | "printedLatin" | "alt";
interface Raw {
  id: string;
  text: string;
  lang: Lang;
  source: Source;
}

/** Every listed form, read straight from the raw records. */
const raw: Raw[] = [];
for (const r of records) {
  raw.push({ id: r.id, text: r.names.la.text, lang: "la", source: "main" });
  raw.push({ id: r.id, text: r.names.en.text, lang: "en", source: "main" });
  raw.push({ id: r.id, text: r.names.ru.text, lang: "ru", source: "main" });
  for (const part of (r.names.ru.printedLatin ?? "").split(";"))
    raw.push({
      id: r.id,
      text: part.trim(),
      lang: "la",
      source: "printedLatin",
    });
  for (const alt of r.names.ru.alt ?? [])
    raw.push({ id: r.id, text: alt, lang: "ru", source: "alt" });
}

/** The six texts that two muscles print alike (hand and foot), as printed in the records. */
const SHARED_TEXTS = [
  "Червеобразные мышцы",
  "Тыльные межкостные мышцы",
  "Mm. lumbricales",
  "Mm. interossei dorsales",
  "M. abductor digiti minimi",
  "M. flexor digiti minimi brevis",
];
const SHARED_PAIRS = [
  [2529, 2679],
  [2530, 2682],
  [2532, 2685],
  [2533, 2686],
].map((g) => g.map(idOf));
const isShared = (f: Raw) => SHARED_TEXTS.includes(f.text);
const partnersOf = (id: string) =>
  new Set(SHARED_PAIRS.find((g) => g.includes(id)) ?? [id]);

/** Fields of a result, whatever its kind. */
const f = (r: Result) => r as unknown as Record<string, unknown>;

/** A result must say what it says: the number of ids agrees with the reason. */
function assertConsistent(r: Result, what: string) {
  if (r.kind === "nearly") {
    const n = r.ids.length;
    if (r.reason === "part-of-name")
      assert.equal(n, 1, `${what} ${JSON.stringify(r)}`);
    else assert.ok(n >= 2, `${what} ${JSON.stringify(r)}`);
    assert.equal(new Set(r.ids).size, n, what);
  }
  if (r.kind === "other") assert.ok(r.ids.length >= 1, what);
}

/** Ways a learner may write one form. */
function spellings(text: string): string[] {
  const out = new Set<string>([text, text.toUpperCase(), text.toLowerCase()]);
  const stripped = text
    .replace(/^\(?(musculus|musculi|mm?\.)\s*/i, "")
    .replace(/\s+muscles?\)?$/i, "")
    .replace(/(^|\s)мышц[аы](\s|$)/gi, " ")
    .trim();
  out.add(stripped);
  out.add(`Musculus ${stripped}`);
  out.add(`${stripped} muscle`);
  out.add(`M.${stripped}`);
  out.add(stripped.replace(/е/g, "ё"));
  out.add(text.replace(/-/g, " "));
  out.add(text.replace(/-/g, ""));
  out.add(text.replace(/-/g, "\u2013"));
  out.add(` ${text}  `.replace(/ /g, "\u00a0"));
  out.add(text.replace(/\./g, ""));
  out.add(text.replace(/й/g, "и\u0306"));
  out.add(text.replace(/ /g, "\u200b"));
  out.add(text.replace(/ /g, "  \t"));
  const toLatin: Record<string, string> = {
    а: "a",
    с: "c",
    е: "e",
    о: "o",
    р: "p",
    х: "x",
    у: "y",
  };
  const toCyr: Record<string, string> = {
    a: "а",
    c: "с",
    e: "е",
    o: "о",
    p: "р",
    x: "х",
    y: "у",
  };
  out.add(
    [...text.toLowerCase()].map((c) => toLatin[c] ?? toCyr[c] ?? c).join(""),
  );
  out.add(text.toLowerCase().replace(/[аеорсх]/g, (c) => toLatin[c] ?? c));
  out.add(text.toLowerCase().replace(/[aceopxy]/g, (c) => toCyr[c] ?? c));
  out.delete("");
  return [...out];
}

test("the raw records give 986 forms, and the index size is reported", () => {
  assert.equal(records.length, 242);
  assert.equal(raw.length, 986);
  assert.equal(raw.filter((x) => x.source === "alt").length, 2);
  assert.equal(raw.filter((x) => x.source === "printedLatin").length, 242 + 16);
  assert.equal(raw.filter(isShared).length, 12);
  assert.ok(raw.some((x) => x.text === "M. peroneus longus"));
  const bytes = (v: unknown) => Buffer.byteLength(JSON.stringify(v), "utf8");
  const small = bytes({
    exact: [...index.exact.entries()],
    words: [...index.words],
  });
  const all = bytes({
    exact: [...index.exact.entries()],
    sorted: [...index.sorted.entries()].map(([k, g]) => [
      k,
      g.hits,
      [...g.keys],
    ]),
    words: [...index.words],
    discriminators: [...index.discriminators],
    postings: [...index.postings.entries()],
    singles: index.singles,
  });
  console.log(
    `index: ${index.stats.forms} forms, ${index.stats.keys} keys, ${index.stats.words} words; ` +
      `JSON.stringify of exact+words: ${small} UTF-8 bytes; of all six tables with sets as arrays: ${all} UTF-8 bytes; ` +
      `built in ${buildMs.toFixed(1)} ms`,
  );
  assert.equal(index.stats.forms, 986);
});

test("every form against every asked muscle: right for its own, nearly only for the shared texts, wrong otherwise", () => {
  let compared = 0;
  let nearly = 0;
  for (const form of raw) {
    const shared = isShared(form);
    const partners = partnersOf(form.id);
    for (const asked of records) {
      const r = checkAnswer(index, asked.id, form.text);
      const grade = gradeOf(r);
      compared++;
      const what = `${asked.id} <- ${form.id} ${JSON.stringify(form.text)} ${JSON.stringify(r)}`;
      assertConsistent(r, what);
      if (shared && partners.has(asked.id)) {
        assert.equal(grade, "nearly", what);
        assert.equal(f(r).reason, "shared-name", what);
        assert.deepEqual(
          [...(f(r).ids as string[])].sort(),
          [...partners].sort(),
          what,
        );
        nearly++;
      } else if (asked.id === form.id) {
        assert.equal(grade, "right", what);
        assert.equal(f(r).reordered, false, what);
        assert.ok((f(r).langs as string[]).includes(form.lang), what);
      } else {
        assert.equal(grade, "wrong", what);
        if (shared)
          assert.deepEqual(
            [...(f(r).ids as string[])].sort(),
            [...partners].sort(),
            what,
          );
        else assert.deepEqual(f(r).ids, [form.id], what);
      }
    }
  }
  assert.equal(nearly, 24);
  console.log(`form x asked comparisons: ${compared}`);
});

test("synonyms keep their source: printedLatin and alt are synonyms, main names are main", () => {
  const ask = (id: number, t: string) => checkAnswer(index, idOf(id), t);
  assert.deepEqual(ask(2652, "M. peroneus longus"), {
    kind: "right",
    how: "synonym",
    lang: "la",
    langs: ["la"],
    reordered: false,
  });
  assert.equal(f(ask(2653, "m. peroneus brevis")).how, "synonym");
  assert.equal(f(ask(2649, "M. peroneus tertius")).how, "synonym");
  assert.equal(f(ask(2412, "копчиковая мышца")).how, "synonym");
  assert.equal(f(ask(2412, "копчиковая мышца")).lang, "ru");
  assert.equal(f(ask(2412, "копчиковая мышца")).kind, "right");
  assert.equal(f(ask(2684, "добавочный сгибатель")).how, "synonym");
  assert.equal(f(ask(2412, "M. ischiococcygeus")).how, "synonym");
  assert.equal(f(ask(2652, "Musculus fibularis longus")).how, "main");
  assert.equal(f(ask(2086, "Bucinator")).how, "main");
  assert.equal(f(ask(2086, "M. buccinator")).how, "synonym");
});

test("every form in many spellings is right for its own muscle (nearly only for the shared texts)", () => {
  let checked = 0;
  for (const form of raw) {
    for (const s of spellings(form.text)) {
      const r = checkAnswer(index, form.id, s);
      checked++;
      const what = `${form.id} ${JSON.stringify(s)} -> ${JSON.stringify(r)}`;
      if (isShared(form) && r.kind === "nearly") {
        assert.equal(r.reason, "shared-name", what);
        assert.deepEqual(
          [...r.ids].sort(),
          [...partnersOf(form.id)].sort(),
          what,
        );
      } else assert.equal(r.kind, "right", what);
    }
  }
  console.log(`spellings checked: ${checked}`);
});

test("shared names: asked for another muscle they are wrong and name both; the TA2 names tell hand and foot apart", () => {
  const r = checkAnswer(index, idOf(2464), "Червеобразные мышцы");
  assert.equal(gradeOf(r), "wrong");
  assert.deepEqual(f(r).ids, [idOf(2532), idOf(2685)]);
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2532), "Musculi lumbricales manus")),
    "right",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2685), "Musculi lumbricales pedis")),
    "right",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2532), "Lumbrical muscles of foot")),
    "wrong",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2679), "Мышца, отводящая мизинец стопы")),
    "right",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2679), "Мышца, отводящая мизинец")),
    "wrong",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2529), "Мышца, отводящая мизинец")),
    "right",
  );
  // In any word order the shared texts stay shared.
  for (const t of [
    "mm lumbricales",
    "dorsales interossei",
    "brevis digiti flexor minimi",
    "межкостные тыльные",
  ])
    assert.equal(
      f(checkAnswer(index, idOf(2533), t)).reason ??
        f(checkAnswer(index, idOf(2530), t)).reason ??
        f(checkAnswer(index, idOf(2532), t)).reason,
      "shared-name",
      t,
    );
});

// Keyboard neighbours, both layouts.
const ROWS = [
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
  "йцукенгшщзхъ",
  "фывапролджэ",
  "ячсмитьбю",
];
const layoutNeighbours = new Map<string, Set<string>>();
for (const [from, to] of [
  [0, 3],
  [3, 6],
] as const) {
  const rows = ROWS.slice(from, to);
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const set = layoutNeighbours.get(ch) ?? new Set<string>();
      for (const [dr, dc] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, -1],
        [1, 0],
      ] as const) {
        const n = rows[r + dr]?.[c + dc];
        if (n) set.add(n);
      }
      layoutNeighbours.set(ch, set);
    });
  });
}

type Kind = "deletion" | "doubling" | "substitution" | "swap";
interface Slip {
  text: string;
  kind: Kind;
  /** The word the slip is in, as it was, and as it is now. */
  was: string;
  now: string;
}

function slips(text: string): Slip[] {
  const out: Slip[] = [];
  const chars = [...text];
  const runAt = (i: number) => {
    let a = i;
    let b = i;
    while (a > 0 && /\p{L}/u.test(chars[a - 1] as string)) a--;
    while (b + 1 < chars.length && /\p{L}/u.test(chars[b + 1] as string)) b++;
    return [a, b] as const;
  };
  const add = (
    kind: Kind,
    i: number,
    replacement: string[],
    removed: number,
  ) => {
    const next = chars
      .slice(0, i)
      .concat(replacement, chars.slice(i + removed));
    const [a, b] = runAt(i);
    const was = chars.slice(a, b + 1).join("");
    const shift = replacement.length - removed;
    const now = next.slice(a, b + 1 + shift).join("");
    out.push({ text: next.join(""), kind, was, now });
  };
  chars.forEach((ch, i) => {
    if (!/\p{L}/u.test(ch)) return;
    add("deletion", i, [], 1);
    add("doubling", i, [ch, ch], 1);
    for (const n of layoutNeighbours.get(ch.toLowerCase()) ?? [])
      add("substitution", i, [n], 1);
    const next = chars[i + 1];
    if (next !== undefined && next !== ch && /\p{L}/u.test(next))
      add("swap", i, [next, ch], 2);
  });
  return out;
}

const words = (t: string) =>
  t
    .toLowerCase()
    .replace(/ё/g, "е")
    .match(/\p{L}+/gu) ?? [];
const rawVocabulary = new Set(raw.flatMap((x) => words(x.text)));
for (const g of ["musculus", "musculi", "muscle", "muscles", "мышца", "мышцы"])
  rawVocabulary.add(g);
const bare = (t: string) =>
  t
    .replace(/^\(?(musculus|musculi|mm?\.)\s*/i, "")
    .replace(/\s+muscles?\)?$/i, "");

test("slips: nothing crosses to another muscle, results are consistent, and repairs happen in every language, source and kind", () => {
  const timer = performance.now();
  const groups = new Map<string, { eligible: number; right: number }>();
  let total = 0;
  let forgiven = 0;
  for (const form of raw) {
    const partners = partnersOf(form.id);
    for (const text of new Set([form.text, bare(form.text)])) {
      const names = new Set(identify(index, text).ids);
      for (const slip of slips(text)) {
        total++;
        const named = identify(index, slip.text);
        const own = checkAnswer(index, form.id, slip.text);
        assertConsistent(own, slip.text);
        if (named.stage === "typo") forgiven++;
        if (named.stage === "typo" || named.stage === "exact")
          for (const m of named.ids)
            assert.ok(
              names.has(m) || partners.has(m),
              `${form.id} ${JSON.stringify(text)} -> ${JSON.stringify(slip.text)} (${named.stage}) names ${m}`,
            );
        if (named.stage === "ambiguous" && own.kind === "nearly")
          assert.equal(own.reason, named.reason);
        const letters = [...slip.text].filter((c) => /\p{L}/u.test(c)).length;
        const eligible =
          !isShared(form) &&
          [...slip.was].length >= 6 &&
          !rawVocabulary.has(slip.now.toLowerCase().replace(/ё/g, "е")) &&
          rawVocabulary.has(slip.was.toLowerCase().replace(/ё/g, "е")) &&
          ![
            "musculus",
            "musculi",
            "muscle",
            "muscles",
            "мышца",
            "мышцы",
          ].includes(slip.was.toLowerCase()) &&
          letters >= 6;
        if (!eligible) continue;
        const key = `${form.lang}/${form.source}/${slip.kind}`;
        const g = groups.get(key) ?? { eligible: 0, right: 0 };
        g.eligible++;
        if (own.kind === "right") g.right++;
        groups.set(key, g);
      }
    }
  }
  const expectedGroups = [];
  for (const kind of ["deletion", "doubling", "substitution", "swap"]) {
    for (const lang of ["ru", "la", "en"])
      expectedGroups.push(`${lang}/main/${kind}`);
    expectedGroups.push(`la/printedLatin/${kind}`, `ru/alt/${kind}`);
  }
  for (const key of expectedGroups) {
    const g = groups.get(key);
    assert.ok(g && g.eligible > 0, `no eligible slips for ${key}`);
    assert.ok(
      g.right / g.eligible >= 0.9,
      `${key}: ${g.right} of ${g.eligible} repaired`,
    );
  }
  const summary = expectedGroups
    .map((k) => `${k} ${groups.get(k)?.right}/${groups.get(k)?.eligible}`)
    .join("; ");
  console.log(
    `slips: ${total}, forgiven ${forgiven}, in ${(performance.now() - timer).toFixed(0)} ms\n  ${summary}`,
  );
  assert.ok(forgiven > total * 0.9, `${forgiven} of ${total} forgiven`);
});

// ---- An independent oracle, written without the code under test -------------------------------
const GENERIC_ORACLE = new Set([
  "musculus",
  "musculi",
  "m",
  "mm",
  "muscle",
  "muscles",
  "мышца",
  "мышцы",
]);
const oracleWords = (t: string): string[] =>
  (
    t
      .toLowerCase()
      .replace(/ё/g, "е")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).filter((w) => !GENERIC_ORACLE.has(w));
/** Raw forms as lists of words: every hyphen reading, with and without a bracketed part. */
const oracleKeys: { words: string[]; id: string }[] = [];
const oracleVocabulary = new Set<string>();
for (const form of raw) {
  const variants = new Set([form.text.replace(/[()]/g, " ")]);
  if (/\(/.test(form.text)) variants.add(form.text.replace(/\([^)]*\)/g, " "));
  for (const v of variants) {
    // Every hyphen is a break or nothing, in every combination ("pubo-analis", "puboanalis").
    const pieces = v.split("-");
    for (let mask = 0; mask < 1 << (pieces.length - 1); mask++) {
      let joined = pieces[0] as string;
      for (let h = 1; h < pieces.length; h++)
        joined += (mask & (1 << (h - 1)) ? "" : " ") + pieces[h];
      const words = oracleWords(joined);
      if (words.length > 0) oracleKeys.push({ words, id: form.id });
    }
    for (const w of oracleWords(v.replace(/-/g, " "))) oracleVocabulary.add(w);
    for (const w of oracleWords(v.replace(/-/g, ""))) oracleVocabulary.add(w);
    for (const w of v
      .toLowerCase()
      .replace(/ё/g, "е")
      .split(/[^\p{L}\p{N}-]+/u)) {
      if (w.includes("-"))
        for (const part of w.split("-")) if (part) oracleVocabulary.add(part);
    }
  }
}
const oracleByLength = new Map<number, typeof oracleKeys>();
const oracleExact = new Map<string, Set<string>>();
const oracleSorted = new Map<string, Set<string>>();
for (const k of oracleKeys) {
  oracleByLength.set(k.words.length, [
    ...(oracleByLength.get(k.words.length) ?? []),
    k,
  ]);
  for (const [map, key] of [
    [oracleExact, k.words.join(" ")],
    [oracleSorted, [...k.words].sort().join(" ")],
  ] as const)
    map.set(key, (map.get(key) ?? new Set()).add(k.id));
}
/** Exactly one letter wrong, missing, extra or swapped; a plain scan, independent of the library. */
function oneEdit(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length)
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] &&
        a[i + 1] === b[i] &&
        a.slice(i + 2) === b.slice(i + 2))
    );
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return long.slice(i + 1) === short.slice(i);
}
const letterCount = (ws: string[]) => ws.join("").replace(/\P{L}/gu, "").length;
const oracleMasked = new Map<string, { id: string; word: string }[]>();
const oracleRest = new Map<string, { id: string; word: string }[]>();
for (const k of oracleKeys) {
  if (letterCount(k.words) < 4) continue;
  k.words.forEach((word, j) => {
    const mask = `${k.words.length}|${j}|${k.words.map((w, m) => (m === j ? "*" : w)).join(" ")}`;
    oracleMasked.set(mask, [
      ...(oracleMasked.get(mask) ?? []),
      { id: k.id, word },
    ]);
    const rest = k.words
      .filter((_, m) => m !== j)
      .sort()
      .join(" ");
    oracleRest.set(rest, [...(oracleRest.get(rest) ?? []), { id: k.id, word }]);
  });
}
const oracleSingles = [...oracleVocabulary].filter(
  (w) => [...w].length === 1 && /\p{L}/u.test(w),
);

/** The muscles a text names exactly, in any order, or by one repair of one word, by brute force. */
function oracleNames(text: string): {
  exact: Set<string>;
  repaired: Set<string>;
} {
  const words = oracleWords(text.replace(/-/g, " "));
  // A typed hyphen is a break or nothing: two readings.
  const joined = oracleWords(text.replace(/-/g, ""));
  const exact = new Set<string>();
  for (const w of [words, joined])
    for (const id of [
      ...(oracleExact.get(w.join(" ")) ?? []),
      ...(oracleSorted.get([...w].sort().join(" ")) ?? []),
    ])
      exact.add(id);
  const repaired = new Set<string>();
  if (exact.size > 0 || words.length === 0 || words.length > 12)
    return { exact, repaired };
  const unknownIn = (ws: string[]) =>
    ws.map((w, i) => (oracleVocabulary.has(w) ? -1 : i)).filter((i) => i >= 0);
  const unknown = unknownIn(words);
  /** One repair of the word at i: the word is one letter off a word of a name with the same other words. */
  const repairWord = (
    ws: string[],
    i: number,
    near: (c: string) => boolean,
  ) => {
    const t = ws[i] as string;
    const mask = `${ws.length}|${i}|${ws.map((w, m) => (m === i ? "*" : w)).join(" ")}`;
    for (const c of oracleMasked.get(mask) ?? [])
      if (near(c.word)) repaired.add(c.id);
    // The same repair, with the words in another order.
    const rest = ws
      .filter((_, m) => m !== i)
      .sort()
      .join(" ");
    for (const c of oracleRest.get(rest) ?? [])
      if (near(c.word)) repaired.add(c.id);
    return t;
  };
  if (unknown.length === 1) {
    const i = unknown[0] as number;
    const t = words[i] as string;
    if (!/^\p{L}+$/u.test(t) || letterCount(words) < 4)
      return { exact, repaired };
    repairWord(words, i, (c) => oneEdit(t, c));
    // A slip in the word for muscle, or the doubled letter of "M." or "Mm.": the word is dropped.
    const slipOfMuscle = [
      "musculus",
      "musculi",
      "muscle",
      "muscles",
      "мышца",
      "мышцы",
    ].some((g) => oneEdit(t, g));
    const doubledShort = ["m", "mm"].some((g) =>
      [...g].some((_, at) => g.slice(0, at) + g[at] + g.slice(at) === t),
    );
    if (words.length > 1 && (slipOfMuscle || doubledShort)) {
      const left = words.filter((_, m) => m !== i);
      if (letterCount(left) >= 4)
        for (const id of [
          ...(oracleExact.get(left.join(" ")) ?? []),
          ...(oracleSorted.get([...left].sort().join(" ")) ?? []),
        ])
          repaired.add(id);
    }
  } else if (unknown.length === 0 && letterCount(words) >= 4) {
    for (const one of oracleSingles)
      for (let p = 0; p <= words.length; p++) {
        const next = [...words.slice(0, p), one, ...words.slice(p)];
        for (const id of oracleExact.get(next.join(" ")) ?? [])
          repaired.add(id);
      }
  }
  // With a hyphen in the text the slip may sit in a hyphen part that is not a word of the names
  // ("sterno-cleido-mastiod"). The joined word is repaired only in such a part, and only when it is
  // the one unknown word of the joined text.
  if (text.includes("-") && letterCount(words) >= 4) {
    const tokens = text
      .toLowerCase()
      .replace(/ё/g, "е")
      .split(/[^\p{L}\p{N}-]+/u)
      .map((t) => t.split("-").filter((p) => p !== ""))
      .filter((p) => p.length > 0 && !GENERIC_ORACLE.has(p.join("")));
    const joinedWords = tokens.map((p) => p.join(""));
    const bad = joinedWords.filter((w) => !oracleVocabulary.has(w));
    if (bad.length === 1 && /^\p{L}+$/u.test(bad[0] as string)) {
      const at = joinedWords.indexOf(bad[0] as string);
      const parts = tokens[at] as string[];
      parts.forEach((part, q) => {
        if (oracleVocabulary.has(part)) return;
        const pre = parts.slice(0, q).join("");
        const post = parts.slice(q + 1).join("");
        repairWord(joinedWords, at, (c) => {
          if (!c.startsWith(pre) || !c.endsWith(post)) return false;
          if (c.length < pre.length + post.length) return false;
          return oneEdit(part, c.slice(pre.length, c.length - post.length));
        });
      });
    }
  }
  return { exact, repaired };
}

/**
 * Muscles that a muscle is easily mixed up with, from the raw forms and plain loops: names that,
 * as sorted word lists, differ by one word that is exchanged, added or left out ("extensor
 * digitorum" and "extensor digitorum longus", "pronator teres" and "teres minor", "levator
 * labii superioris" and "levator nasolabialis"), a one-word name against a two-word name, and the
 * hand/foot partner.
 */
const rivals = new Map<string, Set<string>>();
{
  const sortedWords = (ws: string[]) => [...ws].sort().join(" ");
  const whole = new Map<string, Set<string>>();
  const minusOne = new Map<string, Set<string>>();
  const put = (m: Map<string, Set<string>>, k: string, id: string) =>
    m.set(k, (m.get(k) ?? new Set()).add(id));
  for (const k of oracleKeys) {
    put(whole, sortedWords(k.words), k.id);
    for (let j = 0; j < k.words.length; j++)
      put(minusOne, sortedWords(k.words.filter((_, m) => m !== j)), k.id);
  }
  const pair = (a: string, b: string) => {
    if (a !== b) rivals.set(a, (rivals.get(a) ?? new Set()).add(b));
  };
  for (const k of oracleKeys)
    for (let j = 0; j < k.words.length; j++) {
      const rest = sortedWords(k.words.filter((_, m) => m !== j));
      // One word exchanged. (Two single-word names share the empty rest, which says nothing.)
      if (rest !== "")
        for (const id of minusOne.get(rest) ?? []) {
          pair(k.id, id);
          pair(id, k.id);
        }
      // One word added or left out: the other name is exactly this one without that word.
      for (const id of whole.get(rest) ?? []) {
        pair(k.id, id);
        pair(id, k.id);
      }
    }
  // One name holds all the words of another and more ("Мышца, поднимающая верхнюю губу" inside
  // "Мышца, поднимающая верхнюю губу и крыло носа"), whatever the order and the number of extra words.
  for (const small of oracleKeys.filter((x) => x.words.length > 1))
    for (const big of oracleKeys)
      if (
        big.words.length > small.words.length &&
        small.words.every((w) => big.words.includes(w))
      ) {
        pair(small.id, big.id);
        pair(big.id, small.id);
      }
  for (const g of SHARED_PAIRS)
    for (const a of g) for (const b of g) pair(a, b);
}

/**
 * A learner may put a hyphen into a long word where a listed form has none ("crico-arytenoideus
 * posterior"): the same text with one hyphen, at each place where both halves are words of the names.
 */
function hyphenated(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\p{L}{7,}/gu)) {
    const word = m[0];
    const at = m.index as number;
    for (let cut = 3; cut <= word.length - 3; cut++) {
      const [a, b] = [word.slice(0, cut), word.slice(cut)];
      if (
        oracleVocabulary.has(a.toLowerCase()) &&
        oracleVocabulary.has(b.toLowerCase())
      )
        out.push(
          `${text.slice(0, at)}${a}-${b}${text.slice(at + word.length)}`,
        );
    }
  }
  return out;
}

test("sweep: every single-letter slip of every name, graded for the muscle and its rivals", () => {
  const timer = performance.now();
  let total = 0;
  let right = 0;
  let nearlyAmbiguous = 0;
  let wrongCredit = 0;
  const wrongExamples: string[] = [];
  const refused = new Map<string, string[]>();
  let uniquelyRepairable = 0;
  let compared = 0;
  for (const form of raw) {
    for (const text of new Set([
      form.text,
      bare(form.text),
      ...hyphenated(form.text),
    ])) {
      for (const slip of slips(text)) {
        total++;
        const names = oracleNames(slip.text);
        const reach = new Set([...names.exact, ...names.repaired]);
        const own = checkAnswer(index, form.id, slip.text);
        if (own.kind === "right") right++;
        if (own.kind === "nearly" && own.reason === "typo-fits-several")
          nearlyAmbiguous++;
        // What the oracle says each muscle must get. Several muscles named: nearly for each of them,
        // with the reason and both ids. One muscle: right for it. Others: wrong. Nothing named: no
        // credit, except a part of a name.
        const named = names.exact.size > 0 ? names.exact : names.repaired;
        const sharedPair = SHARED_PAIRS.some(
          (g) => g.length === named.size && g.every((id) => named.has(id)),
        );
        const credit = (id: string, r: Result) => {
          compared++;
          const g = gradeOf(r);
          let fault = "";
          if (named.size === 0) {
            if (
              g !== "wrong" &&
              !(r.kind === "nearly" && r.reason.startsWith("part"))
            )
              fault = "credit for a text that names nothing";
          } else if (!named.has(id)) {
            if (g !== "wrong") fault = "credit for a muscle that is not named";
          } else if (named.size === 1) {
            if (r.kind !== "right") fault = "named alone but not right";
          } else if (
            r.kind !== "nearly" ||
            r.reason !==
              (names.exact.size > 0 || sharedPair
                ? "shared-name"
                : "typo-fits-several") ||
            [...r.ids].sort().join() !== [...named].sort().join()
          )
            fault = "several named but not nearly with the reason and all ids";
          if (fault) {
            wrongCredit++;
            if (wrongExamples.length < 10)
              wrongExamples.push(
                `${fault}: ${id} <- ${JSON.stringify(slip.text)} (${form.id}) ${JSON.stringify(r)}`,
              );
          }
        };
        credit(form.id, own);
        if (reach.size === 1 && reach.has(form.id) && names.exact.size === 0) {
          uniquelyRepairable++;
          if (own.kind !== "right") {
            const key = `${form.lang}/${form.source}`;
            refused.set(key, [
              ...(refused.get(key) ?? []),
              `${form.id} ${JSON.stringify(slip.text)} -> ${JSON.stringify(own)}`,
            ]);
          }
        }
        for (const other of rivals.get(form.id) ?? [])
          credit(other, checkAnswer(index, other, slip.text));
      }
    }
  }
  const refusedCount = [...refused.values()].reduce((a, b) => a + b.length, 0);
  console.log(
    `sweep: ${total} slips, ${right} right for their own muscle, ${nearlyAmbiguous} nearly (several muscles), ` +
      `${uniquelyRepairable} uniquely repairable by the oracle, ${refusedCount} of those refused, ` +
      `${compared} grades compared, ${wrongCredit} wrong credits, in ${(performance.now() - timer).toFixed(0)} ms`,
  );
  for (const [k, v] of refused)
    console.log(
      `  refused ${k}: ${v.length}, e.g. ${v.slice(0, 3).join(" | ")}`,
    );
  for (const e of wrongExamples) console.log(`  WRONG CREDIT ${e}`);
  assert.equal(wrongCredit, 0, wrongExamples.join("\n"));
  assert.equal(
    refusedCount,
    0,
    [...refused.values()].flat().slice(0, 10).join("\n"),
  );
});

test("a typo of one name never earns credit for a nearby name, and a shared name gives nearly with both muscles", () => {
  const ask = (id: number, t: string) => checkAnswer(index, idOf(id), t);
  // Typed by hand from the printed names: a name and the name with a word added, or another word.
  const pairs: [number, string, number, string][] = [
    [2500, "Extensor digitorm", 2645, "Extensor digitorum longu"],
    [2500, "digitorum extensr", 2645, "digitorum extensor lnogus"],
    [2081, "Levator labii superiors", 2082, "Levator nasolabialiss"],
    [
      2081,
      "Мышца, поднимающая верхнюю губ",
      2082,
      "Мышца, поднимающая верхнюю губу и крыло нос",
    ],
    [2478, "Pronator tere", 2459, "teres mior"],
  ];
  for (const [a, typoA, b, typoB] of pairs) {
    assert.equal(ask(a, typoA).kind, "right", typoA);
    assert.deepEqual(f(ask(b, typoA)).ids, [idOf(a)], typoA);
    assert.equal(gradeOf(ask(b, typoA)), "wrong", typoA);
    assert.equal(ask(b, typoB).kind, "right", typoB);
    assert.equal(gradeOf(ask(a, typoB)), "wrong", typoB);
  }
  // The hand and foot muscles that share a Latin name: nearly, with the reason and both muscles,
  // and wrong for any other muscle; the Russian names tell them apart.
  for (const asked of [2529, 2679]) {
    const r = ask(asked, "M. abductor digiti minimmi");
    assert.equal(r.kind, "nearly");
    assert.equal(f(r).reason, "shared-name");
    assert.deepEqual(f(r).ids, [idOf(2529), idOf(2679)]);
    assert.equal(f(r).how, "typo");
  }
  assert.equal(gradeOf(ask(2530, "M. abductor digiti minimmi")), "wrong");
  assert.equal(ask(2529, "Мышца, отводящая мизинц").kind, "right");
  assert.equal(gradeOf(ask(2679, "Мышца, отводящая мизинц")), "wrong");
  assert.equal(ask(2679, "Мышца, отводящая мизинц стопы").kind, "right");
});

test("a doubled letter in the listed abbreviation, and a typo next to a typed hyphen, are forgiven", () => {
  const ask = (id: number, t: string) => checkAnswer(index, idOf(id), t);
  // The doubled letter of "Mm." is a slip of the abbreviation, when the rest names one muscle.
  for (const [id, t] of [
    [2534, "Mmm. interossei palmares"],
    [2534, "mmm interossei palmares"],
    [2312, "Mmm. intercostales interni"],
    [2500, "Mmm. extensor digitorum"],
  ] as const) {
    const r = ask(id, t);
    assert.equal(r.kind, "right", t);
    assert.equal(f(r).how, "typo", t);
  }
  assert.equal(gradeOf(ask(2645, "Mmm. extensor digitorum")), "wrong");
  // The abbreviation does not make a shared name unique, and alone it names nothing.
  assert.equal(ask(2533, "Mmm. interossei dorsales").kind, "nearly");
  assert.equal(ask(2533, "Mmm").kind, "unrecognised");
  assert.equal(ask(2534, "Mmm. interossei palmaress").kind, "unrecognised");
  assert.equal(ask(2534, "Mmmm. interossei palmares").kind, "unrecognised");
  // A hyphen typed where the listed form has none, and a typo in another word.
  assert.equal(ask(2196, "crico-arytenoideus posterior").kind, "right");
  for (const t of [
    "crico-arytenoideus posterio",
    "crico-arytenoideus posteriro",
  ]) {
    const r = ask(2196, t);
    assert.equal(r.kind, "right", t);
    assert.equal(f(r).how, "typo", t);
  }
  assert.equal(ask(2156, "sterno-cleido-mastoid").kind, "right");
  assert.equal(ask(2156, "sterno-cleido-mastiod").kind, "right");
  assert.equal(ask(2156, "Sterno-cleido-mastiod muscle").kind, "right");
  // A hyphen still does not hide a known word, and another muscle is still wrong.
  assert.equal(gradeOf(ask(2418, "Луковично-зубчатая мышца")), "wrong");
  assert.equal(gradeOf(ask(2058, "Височно-ременная мышца")), "wrong");
  assert.equal(gradeOf(ask(2156, "crico-arytenoideus posterio")), "wrong");
  assert.equal(gradeOf(ask(2196, "sterno-cleido-mastiod")), "wrong");
  assert.equal(
    ask(2196, "crico-arytenoideus posterio brevis").kind,
    "unrecognised",
  );
});

test("brackets: a bracketed word is never thrown away, in all three languages", () => {
  const ask = (id: number, t: string) => checkAnswer(index, idOf(id), t);
  // The reviewer's cases.
  assert.equal(gradeOf(ask(2500, "Extensor digitorum (longu)")), "wrong");
  assert.equal(gradeOf(ask(2500, "Extensor digitorum (longus)")), "wrong");
  assert.equal(gradeOf(ask(2645, "Extensor digitorum (longus)")), "right");
  assert.equal(gradeOf(ask(2645, "Extensor digitorum (longu)")), "right");
  assert.equal(gradeOf(ask(2464, "Biceps brachii (biceps femoris)")), "wrong");
  assert.equal(gradeOf(ask(2500, "Extensor digitorum")), "right");
  // The recorded optional brackets still work.
  assert.equal(gradeOf(ask(2300, "Musculus sternalis")), "right");
  assert.equal(gradeOf(ask(2300, "(Musculus sternalis)")), "right");
  assert.equal(gradeOf(ask(2596, "Psoas minor")), "right");
  assert.equal(gradeOf(ask(2374, "M. cremaster")), "right");
  assert.equal(gradeOf(ask(2374, "M. cremaster (male)")), "right");
  // Every form with each single word put in brackets answers exactly as it does without.
  let cases = 0;
  for (const form of raw) {
    const parts = form.text.split(/(\p{L}+)/u);
    for (let i = 1; i < parts.length; i += 2) {
      const bracketed = parts.map((p, j) => (j === i ? `(${p})` : p)).join("");
      for (const asked of [form.id, idOf(2500), idOf(2464)]) {
        const plain = checkAnswer(index, asked, form.text);
        const r = checkAnswer(index, asked, bracketed);
        cases++;
        // Brackets are breaks, so languages may differ ("(Pubo)-analis"); the answer may not.
        const essence = (x: Result) => [
          x.kind,
          f(x).reason,
          f(x).ids,
          f(x).how,
        ];
        assert.deepEqual(essence(r), essence(plain), `${asked} ${bracketed}`);
      }
    }
  }
  console.log(`bracket cases: ${cases}`);
});

test("pasted invisible characters: U+200B breaks a word, the others are not there", () => {
  const ask = (id: number, t: string) =>
    gradeOf(checkAnswer(index, idOf(id), t));
  assert.equal(ask(2464, "biceps\u200bbrachii"), "right");
  assert.equal(ask(2464, "Musculus\u200bbiceps\u200bbrachii"), "right");
  assert.equal(ask(2464, "двуглавая\u200bмышца\u200bплеча"), "right");
  assert.equal(ask(2452, "Musculus\u200bdeltoideus"), "right");
  for (const mark of ["\u00ad", "\u200c", "\u200d", "\u2060", "\ufeff"]) {
    assert.equal(ask(2452, `del${mark}toideus`), "right", JSON.stringify(mark));
    assert.equal(
      ask(2452, `${mark}deltoideus${mark}`),
      "right",
      JSON.stringify(mark),
    );
    assert.equal(
      ask(2452, `Дельтовидная${mark} мышца`),
      "right",
      JSON.stringify(mark),
    );
    assert.equal(
      ask(2464, `Двуглавая мы${mark}шца плеча`),
      "right",
      JSON.stringify(mark),
    );
    assert.equal(
      ask(2464, `biceps${mark}brachii`),
      "wrong",
      `${JSON.stringify(mark)} joins, it does not break`,
    );
  }
});

test("the worst input within 200 characters gives at most two readings and is fast", () => {
  const cases = [
    "a-b ".repeat(50),
    "a-".repeat(100),
    "-".repeat(200),
    "ab-cd-ef-gh-ij-kl-mn-op-qr-st-uv-wx-yz ".repeat(5),
    "extensor-digitorum-longus ".repeat(7),
    "(".repeat(100) + ")".repeat(100),
    "m ".repeat(100),
    "deltoideus ".repeat(18),
    "a".repeat(200),
    "дельтовидная-мышца ".repeat(10),
    "flexor-digitorum-superficialis-".repeat(6),
    "é\u0301".repeat(60),
    "x-".repeat(6) + "a",
  ];
  let readings = 0;
  let worst = 0;
  for (const c of cases) {
    const text = c.slice(0, 200);
    const t = performance.now();
    const prepared = prepare(text);
    const r = checkAnswer(index, idOf(2452), text);
    const ms = performance.now() - t;
    readings = Math.max(readings, prepared.length);
    worst = Math.max(worst, ms);
    assert.ok(
      prepared.length <= 2,
      `${prepared.length} readings for ${JSON.stringify(text.slice(0, 20))}`,
    );
    assert.notEqual(r.kind, "right", text);
    assert.ok(ms < 100, `${ms} ms for ${JSON.stringify(text.slice(0, 20))}`);
  }
  console.log(
    `worst input: at most ${readings} readings, slowest ${worst.toFixed(2)} ms`,
  );
});

test("very short answers are never repaired", () => {
  const short = new Set<string>();
  for (const w of index.words) {
    if ([...w].length > 4) continue;
    short.add(w);
    for (const s of slips(w)) short.add(s.text);
  }
  for (const c of "abcdefghijklmnopqrstuvwxyzабвгдежзийклмнопрстуфхцчшщыьэюя")
    short.add(c);
  let repairedShort = 0;
  for (const t of short) {
    const named = identify(index, t);
    // Under four letters nothing is repaired; a four-letter slip may reach a listed name.
    if ([...t].length <= 3) assert.notEqual(named.stage, "typo", t);
    else if (named.stage === "typo") repairedShort++;
  }
  // The shortest listed name has five letters; a four-letter slip of it is a clear typo.
  assert.equal(gradeOf(checkAnswer(index, idOf(2078), "Мышца смех")), "right");
  assert.equal(gradeOf(checkAnswer(index, idOf(2078), "смх")), "wrong");
  console.log(
    `short answers tried: ${short.size}, repaired (four letters): ${repairedShort}`,
  );
});

test("short words inside a longer answer are repaired when the whole answer has one reading", () => {
  const ask = (id: number, t: string) =>
    gradeOf(checkAnswer(index, idOf(id), t));
  assert.equal(ask(2532, "Lumbrical muscles of hadn"), "right");
  assert.equal(ask(2685, "Lumbrical muscles of fooot"), "right");
  assert.equal(ask(2148, "Длинная мышца шеии"), "right");
  assert.equal(ask(2076, "Depressor anguli ori"), "right");
  // A word that is already a word is never repaired.
  assert.equal(ask(2532, "Lumbrical muscles of foot"), "wrong");
  assert.equal(ask(2086, "buccnator"), "right");
  assert.equal(ask(2086, "bucinatr"), "right");
});

test("a repaired word also gets the word-order rule, and the result keeps both facts", () => {
  const r = checkAnswer(index, idOf(2486), "Digitorum flexro superficialis");
  assert.deepEqual(r, {
    kind: "right",
    how: "typo",
    lang: "la",
    langs: ["la", "en"],
    reordered: true,
  });
  const b = checkAnswer(index, idOf(2464), "Brachii bicepps");
  assert.equal(b.kind, "right");
  assert.equal(f(b).how, "typo");
  assert.equal(f(b).reordered, true);
  assert.equal(
    f(checkAnswer(index, idOf(2486), "Flexro digitorum superficialis"))
      .reordered,
    false,
  );
});

test("typo-fits-several only when at least two muscles really fit", () => {
  // One muscle reached through two repairs is still one muscle.
  assert.equal(
    f(checkAnswer(index, idOf(2086), "buccnator")).reason,
    undefined,
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2532), "Lumbricals of hand")),
    "right",
  );
  // Two muscles reached through two repairs of one word.
  const several = checkAnswer(index, idOf(2459), "teres mijor");
  assert.equal(f(several).reason, "typo-fits-several");
  assert.deepEqual(f(several).ids, [idOf(2459), idOf(2462)]);
  assert.equal(gradeOf(checkAnswer(index, idOf(2644), "teres mijor")), "wrong");
});

test("an exact one-letter pair is never crossed, in both directions", () => {
  const pairs: [string, string][] = [];
  for (const w of index.words)
    for (const n of index.near(w)) if (w < n) pairs.push([w, n]);
  let exercised = 0;
  const seen = new Set<string>();
  for (const [w1, w2] of pairs) {
    for (const [from, to] of [
      [w1, w2],
      [w2, w1],
    ] as const) {
      for (const key of index.postings.get(from) ?? []) {
        const other = key
          .split(" ")
          .map((w) => (w === from ? to : w))
          .join(" ");
        const a = index.exact.get(key);
        const b = index.exact.get(other);
        if (!a || !b) continue;
        const owners = new Set(a.map((h) => index.ids[h.muscle] as string));
        const rivals = new Set(b.map((h) => index.ids[h.muscle] as string));
        if ([...rivals].some((id) => owners.has(id))) continue;
        for (const owner of owners)
          for (const rival of rivals) {
            const tag = `${owner}|${rival}|${key}`;
            if (seen.has(tag)) continue;
            seen.add(tag);
            exercised++;
            assert.equal(
              gradeOf(checkAnswer(index, owner, other)),
              "wrong",
              `${owner} typed ${other}`,
            );
            assert.equal(
              gradeOf(checkAnswer(index, rival, key)),
              "wrong",
              `${rival} typed ${key}`,
            );
            assert.notEqual(gradeOf(checkAnswer(index, owner, key)), "wrong");
            assert.notEqual(gradeOf(checkAnswer(index, rival, other)), "wrong");
          }
      }
    }
  }
  assert.ok(exercised >= 2, `${exercised} cases`);
  // The case the reviewer broke: adductor and abductor hallucis.
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2672), "adductor hallucis")),
    "wrong",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2676), "abductor hallucis")),
    "wrong",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2672), "abductor hallucis")),
    "right",
  );
  assert.equal(
    gradeOf(checkAnswer(index, idOf(2676), "adductor hallucis")),
    "right",
  );
  console.log(
    `one-letter word pairs: ${pairs.length}; exact crossings checked in both directions: ${exercised}`,
  );
});

/** Plain edit distance (with swaps), only for the pairs test. */
function distance(a: string, b: string): number {
  const d: number[][] = Array.from(
    { length: a.length + 1 },
    (_, i) => [i, ...Array(b.length).fill(0)] as number[],
  );
  for (let j = 0; j <= b.length; j++) (d[0] as number[])[j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(
        ((d[i - 1] as number[])[j] as number) + 1,
        ((d[i] as number[])[j - 1] as number) + 1,
        ((d[i - 1] as number[])[j - 1] as number) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, ((d[i - 2] as number[])[j - 2] as number) + 1);
      (d[i] as number[])[j] = v;
    }
  return (d[a.length] as number[])[b.length] as number;
}

test("the words that tell muscles apart are derived, and no typo crosses a pair", () => {
  const expected = [
    "abductor",
    "adductor",
    "longus",
    "brevis",
    "major",
    "minor",
    "superior",
    "inferior",
    "internus",
    "externus",
    "manus",
    "pedis",
    "flexor",
    "extensor",
    "anterior",
    "posterior",
    "lateralis",
    "medialis",
  ];
  for (const w of expected)
    assert.ok(
      index.discriminators.has(w),
      `${w} should be derived from the names`,
    );
  for (const ru of [
    "длинный",
    "короткий",
    "большая",
    "малая",
    "сгибатель",
    "разгибатель",
    "отводящая",
    "приводящая",
    "верхняя",
    "нижняя",
  ])
    assert.ok(
      index.discriminators.has(skeleton(ru)),
      `${ru} should be derived`,
    );
  assert.ok(index.discriminators.size > 100);

  const vocab = [...index.words];
  const alphabet = "abcdefghijklmnopqrstuvwxyzабвгдежзийклмнопрстуфхцчшщъыьэюя";
  let pairs = 0;
  let exercised = 0;
  const reaching = new Set<string>();
  for (let a = 0; a < vocab.length; a++) {
    const w1 = vocab[a] as string;
    for (let b = 0; b < vocab.length; b++) {
      if (a === b) continue;
      const w2 = vocab[b] as string;
      if (Math.abs(w1.length - w2.length) > 2 || distance(w1, w2) > 2) continue;
      pairs++;
      const halves = new Set<string>();
      const edits: string[] = [];
      for (let i = 0; i <= w1.length; i++) {
        if (i < w1.length) edits.push(w1.slice(0, i) + w1.slice(i + 1));
        if (i + 1 < w1.length)
          edits.push(w1.slice(0, i) + w1[i + 1] + w1[i] + w1.slice(i + 2));
        for (const ch of alphabet) {
          edits.push(w1.slice(0, i) + ch + w1.slice(i));
          if (i < w1.length) edits.push(w1.slice(0, i) + ch + w1.slice(i + 1));
        }
      }
      for (const rawEdit of edits) {
        const e = skeleton(rawEdit);
        if (e !== w1 && e !== "" && (e === w2 || withinOneEdit(e, w2)))
          halves.add(e);
      }
      for (const key of index.postings.get(w1) ?? []) {
        const names = index.exact.get(
          key
            .split(" ")
            .map((w) => (w === w1 ? w2 : w))
            .join(" "),
        );
        if (!names) continue;
        const owners = new Set(
          index.exact.get(key)?.map((h) => index.ids[h.muscle] as string),
        );
        const others = new Set(names.map((h) => index.ids[h.muscle] as string));
        if ([...others].some((o) => owners.has(o))) continue;
        for (const h of halves) {
          const text = key
            .split(" ")
            .map((w) => (w === w1 ? h : w))
            .join(" ");
          reaching.add(`${w1}|${w2}`);
          for (const owner of owners) {
            exercised++;
            assert.notEqual(
              gradeOf(checkAnswer(index, owner, text)),
              "right",
              `${key}: ${w1} -> ${h} (towards ${w2}) is right for ${owner}`,
            );
          }
          if (h === w2) continue;
          for (const other of others)
            assert.notEqual(
              gradeOf(checkAnswer(index, other, text)),
              "right",
              `${key}: ${w1} -> ${h} is right for ${other}`,
            );
        }
      }
    }
  }
  assert.ok(exercised > 0);
  console.log(
    `derived words: ${index.discriminators.size}; word pairs within two edits: ${pairs}; distinct ordered pairs that reached a check: ${reaching.size}; individual owner checks: ${exercised}`,
  );
});

test("part of a name: a word that names few muscles counts, one that names many does not", () => {
  const part = (id: number, text: string) => checkAnswer(index, idOf(id), text);
  assert.deepEqual(part(2464, "biceps"), {
    kind: "nearly",
    reason: "part-fits-several",
    ids: [idOf(2464), idOf(2638)],
  });
  assert.deepEqual(part(2464, "Двуглавая мышца"), {
    kind: "nearly",
    reason: "part-fits-several",
    ids: [idOf(2464), idOf(2638)],
  });
  assert.deepEqual(part(2231, "latissimus"), {
    kind: "nearly",
    reason: "part-of-name",
    ids: [idOf(2231)],
  });
  for (const word of [
    "longus",
    "major",
    "rectus",
    "digitorum",
    "superior",
    "flexor",
    "большая",
    "длинная",
  ])
    for (const r of records.slice(0, 60))
      assert.equal(
        checkAnswer(index, r.id, word).kind,
        "unrecognised",
        `${r.id} ${word}`,
      );
  assert.equal(part(2231, "biceps").kind, "unrecognised");
});

test("one answer takes well under a millisecond", () => {
  const sample = raw
    .slice(0, 400)
    .flatMap((t) => [t.text, `${t.text}x`, t.text.slice(1)]);
  const timer = performance.now();
  for (const s of sample) checkAnswer(index, records[0]?.id as string, s);
  const per = (performance.now() - timer) / sample.length;
  console.log(
    `time per answer: ${(per * 1000).toFixed(1)} microseconds over ${sample.length} answers`,
  );
  assert.ok(per < 1, `${per} ms per answer`);
});

test("review round 2: repeated names, short names, hyphens, digits and a missing one-letter word", () => {
  const ask = (id: number, t: string) =>
    gradeOf(checkAnswer(index, idOf(id), t));
  // 1. A repeated complete name is never partial credit.
  for (const id of [2645, 2671, 2500])
    assert.equal(
      ask(id, "Extensor digitorum (Extensor digitorum)"),
      "wrong",
      String(id),
    );
  assert.equal(
    ask(2679, "Мышца, отводящая мизинец (Мышца, отводящая мизинец)"),
    "wrong",
  );
  assert.equal(ask(2452, "Musculus deltoideus Musculus deltoideus"), "wrong");
  assert.equal(ask(2464, "Biceps brachii (Biceps brachii)"), "wrong");
  // 2. Short names with one letter wrong are repaired.
  assert.equal(ask(2660, "Soeus muscle"), "right");
  assert.equal(ask(2130, "M. uvlae"), "right");
  assert.equal(ask(2086, "Щёчня мышца"), "right");
  assert.equal(ask(2078, "Мышца смеах"), "right");
  // 3. A hyphen does not hide a known word.
  assert.equal(ask(2418, "Луковично-зубчатая мышца"), "wrong");
  assert.equal(ask(2058, "Височно-ременная мышца"), "wrong");
  assert.equal(ask(2418, "Луковично-губчатая мышца"), "right");
  assert.equal(ask(2418, "Луковично-губчтая мышца"), "right");
  // 5. A digit is not a letter; a missing one-letter word is a missing letter.
  assert.equal(
    ask(2082, "Мышца, поднимающая верхнюю губу 2 крыло носа"),
    "wrong",
  );
  assert.equal(ask(2685, "Lumbrical muscles 1f foot"), "wrong");
  assert.equal(
    ask(2082, "Мышца, поднимающая верхнюю губу крыло носа"),
    "right",
  );
  assert.equal(
    f(
      checkAnswer(
        index,
        idOf(2082),
        "Мышца, поднимающая верхнюю губу крыло носа",
      ),
    ).how,
    "typo",
  );
});

test("the telling words are derived without regard to word order", () => {
  for (const w of ["pronator", "arytenoid", "teres", "oblique"])
    assert.ok(index.discriminators.has(w), w);
});
