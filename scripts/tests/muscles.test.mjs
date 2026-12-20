// Bad records must fail the check, and the real data must pass it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadAll } from "../../src/data/load.mjs";
import { checkMuscles } from "../../src/data/muscle-schema.mjs";

const ref = (source, locator) => ({ source, ...(locator ? { locator } : {}) });
const sources = [
  {
    id: "ta2",
    title: "TA2",
    url: "https://example.org/ta2",
    accessed: "2026-12-20",
    licence: "CC BY-SA 4.0",
  },
  {
    id: "kolesnikov-ta-ru",
    title: "RU",
    url: "https://example.org/ru",
    accessed: "2026-12-20",
    licence: "CC0",
  },
];
const ta2 = [
  { id: 2001, en: "A muscle", la: "Musculus a" },
  { id: 2002, en: "B muscle", la: "Musculus b" },
  { id: 2003, en: "C muscle", la: "Musculus c" },
];
const allRegions = {
  "head-eye": 0,
  "head-face-scalp": 0,
  "head-middle-ear": 0,
  "head-chewing": 0,
  "head-tongue": 0,
  "head-soft-palate": 0,
  neck: 2,
  pharynx: 0,
  larynx: 0,
  back: 1,
  thorax: 0,
  "abdominal-wall": 0,
  "pelvic-floor-perineum": 0,
  "upper-limb": 0,
  "lower-limb": 0,
};
const exp = { total: 3, regions: allRegions };

const rec = (n, region, la, en) => ({
  id: `ta2-${n}`,
  ta2Id: n,
  region,
  names: {
    la: { text: la, source: ref("ta2") },
    en: { text: en, source: ref("ta2") },
    ru: {
      text: `ру ${n}`,
      source: ref("kolesnikov-ta-ru"),
      ta98: "A04.1.03.001",
      printedLatin: `M. ${n}`,
      page: 44,
    },
  },
  facts: [],
});
const good = () => [
  rec(2001, "neck", "Musculus a", "A muscle"),
  rec(2002, "neck", "Musculus b", "B muscle"),
  rec(2003, "back", "Musculus c", "C muscle"),
];
const run = (muscles, over = {}) =>
  checkMuscles({ muscles, sources, ta2, expected: exp, ...over });
const fails = (muscles, pattern, over) => {
  const problems = run(muscles, over);
  assert.ok(problems.length > 0, "expected the check to fail");
  assert.match(problems.join("\n"), pattern);
};

test("a good list passes", () => assert.deepEqual(run(good()), []));

for (const lang of ["ru", "en", "la"]) {
  test(`missing ${lang} name fails`, () => {
    const m = good();
    delete m[0].names[lang];
    fails(m, new RegExp(`names.${lang}`));
  });
  test(`empty ${lang} name fails`, () => {
    const m = good();
    m[0].names[lang].text = "  ";
    fails(m, new RegExp(`names.${lang}.text`));
  });
  test(`${lang} name without a source fails`, () => {
    const m = good();
    delete m[0].names[lang].source;
    fails(m, new RegExp(`names.${lang}.source`));
  });
  test(`${lang} name from an unregistered source fails`, () => {
    const m = good();
    m[0].names[lang].source = ref("nowhere", "p. 1");
    m[0].names[lang].note = "why";
    fails(m, /unknown source nowhere/);
  });
}

test("a fact without a source fails", () => {
  const m = good();
  m[0].facts = [{ id: "origin-1", kind: "origin", ru: "а", en: "a" }];
  fails(m, /facts.0.sources/);
});
test("a fact with an empty source list fails", () => {
  const m = good();
  m[0].facts = [
    { id: "origin-1", kind: "origin", ru: "а", en: "a", sources: [] },
  ];
  fails(m, /facts.0.sources/);
});
test("a fact citing an unregistered source fails", () => {
  const m = good();
  m[0].facts = [
    {
      id: "nerve-1",
      kind: "nerve",
      ru: "а",
      en: "a",
      sources: [ref("nowhere")],
    },
  ];
  fails(m, /unknown source nowhere/);
});
test("a sourced fact passes and keeps the ID", () => {
  const m = good();
  m[0].facts = [
    {
      id: "action-1",
      kind: "action",
      ru: "а",
      en: "a",
      sources: [ref("kolesnikov-ta-ru", "p. 3")],
    },
  ];
  assert.deepEqual(run(m), []);
});
test("two facts with one ID fail", () => {
  const f = {
    id: "action-1",
    kind: "action",
    ru: "а",
    en: "a",
    sources: [ref("kolesnikov-ta-ru")],
  };
  const m = good();
  m[0].facts = [f, f];
  fails(m, /duplicate fact id/);
});

test("an unknown TA2 ID fails", () => {
  const m = good();
  m[0].ta2Id = 9999;
  m[0].id = "ta2-9999";
  fails(m, /unknown TA2 ID 9999/);
});
test("a duplicate TA2 ID fails", () => {
  const m = good();
  m[1] = structuredClone(m[0]);
  fails(m, /duplicate (TA2 )?ID|duplicate id/);
});
test("an id that does not match the TA2 ID fails", () => {
  const m = good();
  m[0].id = "ta2-2002";
  fails(m, /id must be ta2-2001/);
});
test("a name that differs from TA2 fails", () => {
  const m = good();
  m[0].names.la.text = "Musculus x";
  fails(m, /Latin name differs from TA2/);
  const n = good();
  n[0].names.en.text = "X";
  fails(n, /English name differs from TA2/);
});
test("a missing TA2 ID needs a reason", () => {
  const m = good();
  m[2].ta2Id = null;
  m[2].id = "added-c";
  fails(m, /addedBecause is required/);
  m[2].addedBecause = { reason: "not in TA2", source: ref("kolesnikov-ta-ru") };
  assert.deepEqual(run(m), []);
});
test("an unknown region fails", () => {
  const m = good();
  m[0].region = "tail";
  fails(m, /region/);
});
test("a wrong total fails", () => {
  fails(good().slice(0, 2), /total: 2 entries, expected 3/);
});
test("a wrong region count fails", () => {
  const m = good();
  m[1].region = "back";
  fails(m, /region neck: 1 entries, expected 2/);
});
test("a duplicate source ID fails", () => {
  fails(good(), /duplicate source id/, { sources: [...sources, sources[0]] });
});
test("a source without a licence fails", () => {
  const bad = [{ ...sources[0], licence: "" }, sources[1]];
  fails(good(), /licence/, { sources: bad });
});

test("an unresolved muscle counts but fails the complete check", () => {
  const m = good().slice(0, 2);
  const unresolved = [
    { id: "ta2-2003", ta2Id: 2003, region: "back", reason: "no source" },
  ];
  assert.deepEqual(run(m, { unresolved }), []);
  fails(m, /no sourced Russian name yet/, {
    unresolved,
    requireComplete: true,
  });
});
test("an unresolved muscle with an unknown TA2 ID fails", () => {
  const unresolved = [
    { id: "ta2-9999", ta2Id: 9999, region: "back", reason: "x" },
  ];
  fails(good().slice(0, 2), /unknown TA2 ID 9999/, { unresolved });
});
test("an unresolved muscle that also has a record fails", () => {
  const unresolved = [
    { id: "ta2-2003", ta2Id: 2003, region: "back", reason: "x" },
  ];
  fails(good(), /also has a record/, { unresolved });
});

test("the real list passes: 242 entries with the expected region counts", () => {
  const problems = checkMuscles(loadAll());
  assert.deepEqual(problems, []);
});

test("a Russian name from another source needs a locator and a note", () => {
  const m = good();
  const { page: _, ...ru } = m[0].names.ru;
  const use = (extra, source) => {
    m[0].names.ru = { ...ru, ...extra, source: { source: "ta2", ...source } };
  };
  use({ note: "why" }, { locator: "page 4" });
  assert.deepEqual(run(m), []);
  use({}, { locator: "page 4" });
  fails(m, /names.ru.note/);
  use({ note: "why" }, {});
  fails(m, /names.ru.source.locator/);
});

test("a Russian name needs its TA98 code, printed Latin form and page", () => {
  for (const key of ["ta98", "printedLatin", "page"]) {
    const m = good();
    delete m[0].names.ru[key];
    fails(m, new RegExp(`names.ru.${key}`));
  }
  const m = good();
  m[0].names.ru.ta98 = "not a code";
  fails(m, /names.ru.ta98/);
});
