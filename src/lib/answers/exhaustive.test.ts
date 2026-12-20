// Tests over the real 242 records: every accepted form, and every one-letter slip of it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadAll } from "../../data/load.mjs";
import { checkAnswer, identify } from "./check.ts";
import { withinOneEdit } from "./edit.ts";
import { skeleton } from "./fold.ts";
import { buildIndex, formsOf, type MuscleRecord } from "./index.ts";

const records = loadAll().muscles as MuscleRecord[];
const started = performance.now();
const index = buildIndex(records);
const buildMs = performance.now() - started;

const idOf = (ta2: number) => `ta2-${ta2}`;
/** The muscles whose texts are the same once "Musculus" and "M." are left out, each group a clash. */
const SHARED: string[][] = [
  [2529, 2679], // abductor digiti minimi: printedLatin only
  [2530, 2682], // flexor digiti minimi brevis: printedLatin only
  [2532, 2685], // lumbricales and Червеобразные мышцы
  [2533, 2686], // interossei dorsales and Тыльные межкостные мышцы
].map((g) => g.map(idOf));
const sharedWith = (id: string) =>
  new Set(SHARED.find((g) => g.includes(id)) ?? [id]);

const texts = records.flatMap((r) =>
  formsOf(r).map(([t]) => ({ id: r.id, text: t })),
);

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
  // Look-alike letters typed in the other script.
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

test("index size and build time are reported", () => {
  const json = JSON.stringify({
    exact: [...index.exact.entries()],
    words: [...index.words],
  }).length;
  console.log(
    `index: ${index.stats.forms} forms, ${index.stats.keys} keys, ${index.stats.words} words, ` +
      `${json} bytes as JSON, built in ${buildMs.toFixed(1)} ms`,
  );
  assert.equal(records.length, 242);
  assert.ok(index.stats.keys > 242);
});

test("every accepted form of every muscle is right for that muscle", () => {
  let checked = 0;
  for (const r of records) {
    for (const [text] of formsOf(r)) {
      for (const s of spellings(text)) {
        const result = checkAnswer(index, r.id, s);
        checked++;
        if (sharedWith(r.id).size > 1 && result.kind === "nearly") {
          assert.equal(result.reason, "shared-name", `${r.id} ${s}`);
          assert.ok(result.ids.includes(r.id));
          continue;
        }
        assert.equal(
          result.kind,
          "right",
          `${r.id} ${JSON.stringify(s)} -> ${JSON.stringify(result)}`,
        );
      }
    }
  }
  console.log(`forms and spellings checked: ${checked}`);
});

test("a main name that names one muscle is right, not nearly, in all three languages", () => {
  for (const r of records) {
    if (sharedWith(r.id).size > 1) continue;
    for (const text of [r.names.la.text, r.names.en.text, r.names.ru.text]) {
      const result = checkAnswer(index, r.id, text);
      assert.equal(result.kind, "right", `${r.id} ${text}`);
    }
  }
});

test("no accepted form of one muscle is right for another, except the shared names", () => {
  const clashes = new Set<string>();
  for (const { id, text } of texts) {
    for (const s of spellings(text)) {
      const named = identify(index, s);
      assert.notEqual(named.stage, "none", `${id} ${s}`);
      for (const other of named.ids) {
        if (other === id) continue;
        assert.ok(
          sharedWith(id).has(other),
          `${id} ${JSON.stringify(s)} also names ${other}`,
        );
        clashes.add([id, other].sort().join(" "));
      }
    }
  }
  assert.deepEqual(
    [...clashes].sort(),
    SHARED.map((g) => [...g].sort().join(" ")).sort(),
  );
});

test("the shared names are exactly the listed ones, whatever the asked muscle", () => {
  for (const [a, b] of SHARED) {
    for (const asked of [a, b]) {
      for (const text of [
        "Червеобразные мышцы",
        "Mm. lumbricales",
        "interossei dorsales",
        "abductor digiti minimi",
        "M. flexor digiti minimi brevis",
        "Тыльные межкостные мышцы",
      ]) {
        const named = identify(index, text);
        if (!named.ids.includes(asked as string)) continue;
        const r = checkAnswer(index, asked as string, text);
        assert.equal(r.kind, "nearly");
      }
    }
  }
  // A shared name asked for another muscle is "other" with every muscle it names.
  const r = checkAnswer(index, idOf(2464), "Червеобразные мышцы");
  assert.deepEqual(r.kind === "other" ? r.ids : null, [idOf(2532), idOf(2685)]);
  // The TA2 Latin names tell hand and foot apart and are right.
  assert.equal(
    checkAnswer(index, idOf(2532), "Musculi lumbricales manus").kind,
    "right",
  );
  assert.equal(
    checkAnswer(index, idOf(2685), "Musculi lumbricales pedis").kind,
    "right",
  );
  assert.equal(
    checkAnswer(index, idOf(2532), "Lumbrical muscles of foot").kind,
    "other",
  );
  assert.equal(
    checkAnswer(index, idOf(2679), "Мышца, отводящая мизинец стопы").kind,
    "right",
  );
  assert.equal(
    checkAnswer(index, idOf(2679), "Мышца, отводящая мизинец").kind,
    "other",
  );
  assert.equal(
    checkAnswer(index, idOf(2529), "Мышца, отводящая мизинец").kind,
    "right",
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
for (const [layoutStart, layoutEnd] of [
  [0, 3],
  [3, 6],
] as const) {
  const rows = ROWS.slice(layoutStart, layoutEnd);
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

function slips(text: string): string[] {
  const out: string[] = [];
  const chars = [...text];
  chars.forEach((ch, i) => {
    if (!/\p{L}/u.test(ch)) return;
    out.push(
      chars
        .slice(0, i)
        .concat(chars.slice(i + 1))
        .join(""),
    );
    out.push(
      chars
        .slice(0, i + 1)
        .concat(ch, chars.slice(i + 1))
        .join(""),
    );
    for (const n of layoutNeighbours.get(ch.toLowerCase()) ?? [])
      out.push(
        chars
          .slice(0, i)
          .concat(n, chars.slice(i + 1))
          .join(""),
      );
    const next = chars[i + 1];
    if (next !== undefined && next !== ch && /\p{L}/u.test(next))
      out.push(
        chars
          .slice(0, i)
          .concat(next, ch, chars.slice(i + 2))
          .join(""),
      );
  });
  return out;
}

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
  ]) {
    for (const r of records.slice(0, 60))
      assert.equal(
        checkAnswer(index, r.id, word).kind,
        "unrecognised",
        `${r.id} ${word}`,
      );
  }
  assert.equal(part(2464, "brachii").kind, "nearly");
  assert.equal(part(2638, "biceps").kind, "nearly");
  assert.equal(part(2231, "biceps").kind, "unrecognised");
});

test("short words are never repaired", () => {
  assert.equal(
    checkAnswer(index, idOf(2148), "Длинная мышца шеи").kind,
    "right",
  );
  assert.equal(
    checkAnswer(index, idOf(2148), "Длинная мышца шей").kind,
    "unrecognised",
  );
  assert.equal(
    checkAnswer(index, idOf(2076), "Depressor anguli ori").kind,
    "unrecognised",
  );
  assert.equal(
    checkAnswer(index, idOf(2076), "Depressor anguli oris").kind,
    "right",
  );
});

test("a one-letter slip never turns a form into a muscle it does not name", () => {
  const started = performance.now();
  let slipsChecked = 0;
  let forgiven = 0;
  let literal = 0;
  const literalNames: string[] = [];
  for (const { id, text } of texts) {
    const own = sharedWith(id);
    const bare = text
      .replace(/^\(?(musculus|musculi|mm?\.)\s*/i, "")
      .replace(/\s+muscles?\)?$/i, "");
    for (const form of new Set([text, bare])) {
      const naming = identify(index, form).ids;
      for (const slip of slips(form)) {
        slipsChecked++;
        const named = identify(index, slip);
        if (named.stage === "typo") {
          forgiven++;
          for (const m of named.ids)
            assert.ok(
              naming.includes(m) || own.has(m),
              `${id} ${JSON.stringify(form)} -> ${JSON.stringify(slip)} typo-matched ${m}`,
            );
        } else if (named.stage === "exact" || named.stage === "order") {
          // The slip is, letter for letter, the name of a muscle. It is that muscle's name.
          for (const m of named.ids)
            if (!naming.includes(m) && !own.has(m)) {
              literal++;
              literalNames.push(`${form} -> ${slip} = ${m}`);
            }
        }
      }
    }
  }
  console.log(
    `slips checked: ${slipsChecked}, forgiven as typos: ${forgiven}, ` +
      `slips that are another muscle's own name: ${literal}, in ${(performance.now() - started).toFixed(0)} ms`,
  );
  for (const l of literalNames.slice(0, 40)) console.log(`  literal: ${l}`);
  assert.ok(
    forgiven > slipsChecked / 4,
    "most long-word slips should be forgiven",
  );
});

/** Plain one-edit-or-two distance, only for the pairs test. */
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

test("the words that tell muscles apart are derived, and none can be crossed by a typo", () => {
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
  // Russian pairs are found as well, in the folded spelling of the index (look-alike letters in Latin).
  const found = [...index.discriminators];
  assert.ok(found.length > 40, `derived ${found.length} words`);
  assert.ok(
    found.some((w) => /\P{ASCII}/u.test(w)),
    "no Russian word derived",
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

  // Every pair of words at most two edits apart, in every form that holds one of them.
  const vocab = [...index.words];
  let pairs = 0;
  let crossings = 0;
  const alphabet = "abcdefghijklmnopqrstuvwxyzабвгдежзийклмнопрстуфхцчшщъыьэюя";
  for (let a = 0; a < vocab.length; a++) {
    const w1 = vocab[a] as string;
    for (let b = 0; b < vocab.length; b++) {
      if (a === b) continue;
      const w2 = vocab[b] as string;
      if (Math.abs(w1.length - w2.length) > 2 || distance(w1, w2) > 2) continue;
      pairs++;
      // Words at one edit from w1 that are also at most one edit from w2 (w2 itself if it is one edit away).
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
      for (const raw of edits) {
        // The index reads look-alike letters of both scripts as one, so compare the way it does.
        const e = skeleton(raw);
        if (e !== w1 && e !== "" && (e === w2 || withinOneEdit(e, w2)))
          halves.add(e);
      }
      for (const key of index.postings.get(w1) ?? []) {
        const swapped = key
          .split(" ")
          .map((w) => (w === w1 ? w2 : w))
          .join(" ");
        const names = index.exact.get(swapped);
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
            const r = checkAnswer(index, owner, text);
            if (r.kind === "right" && h !== w2) {
              crossings++;
              assert.fail(
                `${key}: ${w1} -> ${h} (towards ${w2}) is right for ${owner}`,
              );
            }
          }
          if (h === w2) continue;
          for (const other of others) {
            const r = checkAnswer(index, other, text);
            if (r.kind === "right")
              assert.fail(`${key}: ${w1} -> ${h} is right for ${other}`);
          }
        }
      }
    }
  }
  console.log(
    `derived words: ${index.discriminators.size}; word pairs within two edits: ${pairs}; crossings: ${crossings}`,
  );
  assert.equal(crossings, 0);
});

test("one answer takes well under a millisecond", () => {
  const sample = texts
    .slice(0, 400)
    .flatMap((t) => [t.text, `${t.text}x`, t.text.slice(1)]);
  const started = performance.now();
  for (const s of sample) checkAnswer(index, records[0]?.id as string, s);
  const per = (performance.now() - started) / sample.length;
  console.log(
    `time per answer: ${(per * 1000).toFixed(1)} microseconds over ${sample.length} answers`,
  );
  assert.ok(per < 1, `${per} ms per answer`);
});
