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
  const subset = JSON.stringify({
    exact: [...index.exact.entries()],
    words: [...index.words],
  });
  console.log(
    `index: ${index.stats.forms} forms, ${index.stats.keys} keys, ${index.stats.words} words; ` +
      `exact table and word list as JSON: ${Buffer.byteLength(subset, "utf8")} UTF-8 bytes; ` +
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
        assert.ok(r.ids.includes(form.id), what);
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

test("very short answers are never repaired, and become right only as a listed form", () => {
  const short = new Set<string>();
  for (const w of index.words) {
    if ([...w].length > 5) continue;
    short.add(w);
    for (const s of slips(w)) short.add(s.text);
  }
  for (const c of "abcdefghijklmnopqrstuvwxyzабвгдежзийклмнопрстуфхцчшщыьэюя")
    short.add(c);
  for (const t of short) {
    const named = identify(index, t);
    // A typed answer of five letters or fewer is never repaired. A longer slip of a short word
    // may reach a listed form of six letters or more, and nothing shorter.
    if ([...t].length <= 5) assert.notEqual(named.stage, "typo", t);
    if (named.stage === "exact")
      assert.ok(index.exact.has(prepare(t)[0]?.join(" ") as string), t);
  }
  // The only forms with fewer than six letters are listed ones, and a slip of them is refused.
  const tiny = raw.filter(
    (x) =>
      [...x.text.replace(/\P{L}/gu, "")].length < 12 &&
      prepare(x.text).every((w) => w.join("").length < 6),
  );
  assert.ok(tiny.length >= 1);
  for (const t of tiny) {
    assert.equal(gradeOf(checkAnswer(index, t.id, t.text)), "right");
    for (const s of slips(t.text))
      assert.notEqual(f(checkAnswer(index, t.id, s.text)).how, "typo", s.text);
  }
  console.log(
    `short answers tried: ${short.size}; listed forms under six letters: ${tiny.map((x) => x.text).join(", ")}`,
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
    `derived words: ${index.discriminators.size}; word pairs within two edits: ${pairs}; exercised crossing checks: ${exercised}`,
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
