// Bad records must fail the check, and the real data must pass it.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadAll } from "../../src/data/load.mjs";
import { checkMuscles } from "../../src/data/muscle-schema.mjs";

// sha256 of src/data/approved-muscles.json as reviewed. Change it only with that review.
const APPROVED_SHA256 =
  "c2d22e1e4ceced0407ed4731d533319c6f36aaa7df0b68a57722a7533a5a05c4";

const ref = (source, locator) => ({ source, ...(locator ? { locator } : {}) });
const sources = [
  {
    id: "ta2-z-anatomy",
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
  {
    id: "other",
    title: "Other",
    url: "https://example.org/other",
    accessed: "2026-12-20",
    licence: "none stated",
  },
];
const ta2 = [
  { id: 2001, en: "A muscle", la: "Musculus a" },
  { id: 2002, en: "B muscle", la: "Musculus b" },
  { id: 2003, en: "C muscle", la: "Musculus c" },
  { id: 2004, en: "Common ring", la: "Anulus communis" },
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
    la: { text: la, source: ref("ta2-z-anatomy", String(n)) },
    en: { text: en, source: ref("ta2-z-anatomy", String(n)) },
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
// The reference list of approved muscles. It never follows the records under test.
const approved = [
  { id: "ta2-2001", region: "neck" },
  { id: "ta2-2002", region: "neck" },
  { id: "ta2-2003", region: "back" },
];
const run = (muscles, over = {}) =>
  checkMuscles({
    muscles,
    sources,
    ta2,
    expected: exp,
    approved,
    corrections: [],
    ...over,
  });
const fails = (muscles, pattern, over) => {
  const problems = run(muscles, over);
  assert.ok(problems.length > 0, "expected the check to fail");
  assert.match(problems.join("\n"), pattern);
};

test("a good list passes", () => assert.deepEqual(run(good()), []));

for (const [lang, mark] of [
  ["ru", "\u0483"],
  ["ru", "\u0482"],
  ["en", "\u2160"],
  ["la", "\u2160"],
]) {
  test(`a ${lang} name of only U+${mark.charCodeAt(0).toString(16)} fails`, () => {
    const m = good();
    m[0].names[lang].text = mark;
    fails(m, new RegExp(`names.${lang}.text`));
  });
}

for (const source of ["ta2-z-anatomy", "fipat-ta2"])
  test(`a fact may cite only a row of ${source} that exists`, () => {
    const m = good();
    const registered = [...sources, { ...sources[0], id: "fipat-ta2" }];
    const cite = (locator) => {
      m[0].facts = [
        {
          id: "origin-1",
          kind: "origin",
          ru: "а",
          en: "a",
          sources: [ref(source, locator)],
        },
      ];
    };
    cite("2004");
    assert.deepEqual(run(m, { sources: registered }), []);
    for (const locator of ["9999", "null", undefined]) {
      cite(locator);
      fails(m, /no TA2 row/, { sources: registered });
    }
  });

test("a correction from the official TA2 must cite its own row", () => {
  const registered = [...sources, { ...sources[0], id: "fipat-ta2" }];
  const correct = (locator) => [
    {
      ta2Id: 2001,
      lang: "la",
      text: "Musculus alpha",
      source: ref("fipat-ta2", locator),
      reason: "misprint",
    },
  ];
  const m = good();
  for (const locator of ["9999", "2002"]) {
    m[0].names.la = {
      text: "Musculus alpha",
      source: ref("fipat-ta2", locator),
    };
    fails(m, /must cite TA2 row 2001/, {
      sources: registered,
      corrections: correct(locator),
    });
  }
  m[0].names.la.source.locator = "2001";
  assert.deepEqual(
    run(m, { sources: registered, corrections: correct("2001") }),
    [],
  );
});

// Every name, code and citation was checked against its source. The hash makes any later change
// visible: check the new value against the source, then update the hash in the same pull request.
const NAMES_HASH =
  "0dff85996d63f00d861bb6566ba086b8164eeea4fc2627d0b0f79aea7a6aa602";
const namesHash = (muscles) =>
  createHash("sha256")
    .update(JSON.stringify(muscles.map((m) => [m.id, m.names])))
    .digest("hex");
test("the names are the reviewed ones", () => {
  assert.equal(namesHash(loadAll().muscles), NAMES_HASH);
});

test("a corrected TA2 name must be used, with its own source", () => {
  const source = ref("kolesnikov-ta-ru", "page 4");
  const corrections = [
    {
      ta2Id: 2001,
      lang: "la",
      text: "Musculus alpha",
      source,
      reason: "misprint",
    },
  ];
  const m = good();
  fails(m, /Latin name/, { corrections });
  m[0].names.la = {
    text: "Musculus alpha",
    source: ref("ta2-z-anatomy", "2001"),
  };
  fails(m, /must cite/, { corrections });
  m[0].names.la = { text: "Musculus alpha", source };
  assert.deepEqual(run(m, { corrections }), []);
  fails(m, /Latin name/);
  fails(m, /unknown TA2 ID 9999/, {
    corrections: [...corrections, { ...corrections[0], ta2Id: 9999 }],
  });
  fails(m, /unknown source nowhere/, {
    corrections: [{ ...corrections[0], source: ref("nowhere", "p. 1") }],
  });
});

test("no name repeats a word or carries a table's own label", () => {
  for (const r of loadAll().muscles)
    for (const lang of ["la", "en", "ru"]) {
      // Brackets round a whole name are TA2's sign for a muscle that not everyone has.
      const text = r.names[lang].text.replace(/^\((.*)\)$/, "$1");
      assert.doesNotMatch(
        text,
        /(?<!\p{L})(\p{L}+) \1(?!\p{L})|system|[()]|\./iu,
        `${r.id} ${text}`,
      );
    }
});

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
    if (lang === "ru") m[0].names[lang].note = "why";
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
  fails(m, /Latin name "Musculus x" must be "Musculus a"/);
  const n = good();
  n[0].names.en.text = "X";
  fails(n, /English name ".*" must be "/);
});
test("a missing TA2 ID needs a reason", () => {
  const m = good();
  m[2].ta2Id = null;
  m[2].id = "added-puborectalis";
  const withPubo = [
    ...approved.slice(0, 2),
    { id: "added-puborectalis", region: "back" },
  ];
  fails(m, /addedBecause is required/, { approved: withPubo });
  m[2].addedBecause = { reason: "not in TA2", source: ref("kolesnikov-ta-ru") };
  for (const lang of ["la", "en"])
    m[2].names[lang].source = ref("kolesnikov-ta-ru", "A04.5.04.007");
  assert.deepEqual(run(m, { approved: withPubo }), []);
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
  assert.deepEqual(run(m, { unresolved, requireComplete: false }), []);
  fails(m, /no sourced Russian name yet/, { unresolved });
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
  const data = loadAll();
  assert.deepEqual(data.unresolved, []);
  assert.equal(data.muscles.length, 242);
  assert.deepEqual(checkMuscles(data), []);
});

test("a Russian name from another source needs a locator and a note", () => {
  const m = good();
  const { page: _, ...ru } = m[0].names.ru;
  const use = (extra, source) => {
    m[0].names.ru = { ...ru, ...extra, source: { source: "other", ...source } };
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

// ---- repair round 1

test("only added-puborectalis may have no TA2 ID", () => {
  const m = good();
  m[2].ta2Id = null;
  m[2].id = "added-imaginary";
  m[2].addedBecause = { reason: "not in TA2", source: ref("kolesnikov-ta-ru") };
  fails(m, /ta2Id: null is only allowed for added-puborectalis/);
  const n = good();
  n[2].ta2Id = null;
  n[2].id = "ta2-9999";
  n[2].addedBecause = { reason: "x", source: ref("kolesnikov-ta-ru") };
  fails(n, /ta2Id: null is only allowed for added-puborectalis/);
});
test("the list fails when added-puborectalis is approved but missing", () => {
  const withPubo = [...approved, { id: "added-puborectalis", region: "back" }];
  fails(good(), /approved muscle added-puborectalis has no record/, {
    approved: withPubo,
    expected: { total: 4, regions: { ...allRegions, back: 2 } },
  });
});
test("a TA2 row that is not an approved muscle fails", () => {
  const m = good();
  m[0] = rec(2004, "neck", "Anulus communis", "Common ring");
  fails(m, /ta2-2004: is not an approved muscle/);
});
test("a region swap that keeps the counts fails", () => {
  const m = good();
  m[1].region = "back";
  m[2].region = "neck";
  fails(m, /ta2-2002: is in back, approved region is neck/);
});
test("the approved list is the one reviewed: 242 entries, pinned by hash", () => {
  const data = loadAll();
  assert.equal(data.approved.length, 242);
  const text = readFileSync(
    new URL("../../src/data/approved-muscles.json", import.meta.url),
  );
  assert.equal(
    createHash("sha256").update(text).digest("hex"),
    APPROVED_SHA256,
    "approved-muscles.json changed: it needs the review described in the spec",
  );
  const per = {};
  for (const a of data.approved) per[a.region] = (per[a.region] ?? 0) + 1;
  assert.deepEqual(per, data.expected.regions);
  const known = new Set(data.ta2.map((r) => r.id));
  for (const a of data.approved)
    if (a.id !== "added-puborectalis")
      assert.ok(known.has(Number(a.id.slice(4))), `${a.id} is not in TA2`);
});
test("the records follow the documented order", () => {
  const m = good();
  [m[0], m[1]] = [m[1], m[0]];
  fails(m, /records are not in the documented order/);
});

for (const [lang, bad] of [
  ["ru", "\u200b"],
  ["ru", "abc"],
  ["la", "\u200b"],
  ["la", "мышца"],
  ["en", "\u200b\u200b"],
  ["en", "123"],
]) {
  test(`a ${lang} name without a letter of its script fails (${JSON.stringify(bad)})`, () => {
    const m = good();
    m[0].names[lang].text = bad;
    fails(m, new RegExp(`names.${lang}.text`));
  });
}

test("a misspelled or extra field fails at every level", () => {
  const cases = [
    (m) => {
      m[0].names.la.extra = 1;
    },
    (m) => {
      m[0].names.la.source.locater = "x";
    },
    (m) => {
      m[0].names.ru.pgae = 3;
    },
    (m) => {
      m[0].facts = [
        {
          id: "action-1",
          kind: "action",
          ru: "а",
          en: "a",
          sources: [ref("other")],
          x: 1,
        },
      ];
    },
    (m) => {
      m[0].facts = [
        {
          id: "action-1",
          kind: "action",
          ru: "а",
          en: "a",
          sources: [{ source: "other", locater: "p. 1" }],
        },
      ];
    },
  ];
  for (const change of cases) {
    const m = good();
    change(m);
    fails(m, /Unrecognized key/);
  }
  const m = good();
  m[2].ta2Id = null;
  m[2].id = "added-puborectalis";
  m[2].addedBecause = { reason: "x", source: ref("other"), more: 1 };
  fails(m, /Unrecognized key/, {
    approved: [
      ...approved.slice(0, 2),
      { id: "added-puborectalis", region: "back" },
    ],
  });
  fails(good(), /Unrecognized key/, {
    sources: [{ ...sources[0], extra: 1 }, ...sources.slice(1)],
  });
});

test("a source date must be a real calendar date", () => {
  for (const accessed of ["2026-15-51", "2026-02-30", "2026-00-10"]) {
    fails(good(), /accessed/, {
      sources: [{ ...sources[0], accessed }, ...sources.slice(1)],
    });
  }
});
test("a TA2 name must cite the record's own TA2 row", () => {
  const m = good();
  m[0].names.en.source.locator = "9999";
  fails(m, /names.en must cite ta2-z-anatomy 2001/);
  const n = good();
  delete n[0].names.la.source.locator;
  fails(n, /must cite ta2-z-anatomy/);
});

test("names checked against the page images stay as printed", () => {
  const byId = new Map(loadAll().muscles.map((m) => [m.id, m.names.ru]));
  assert.equal(
    byId.get("ta2-2517").text,
    "Длинная мышца, отводящая большой палец кисти",
  );
  const triceps = byId.get("ta2-2471");
  assert.equal(triceps.text, "Трехглавая мышца плеча");
  assert.equal(triceps.source.source, "mkgtu-anatomy-helper");
  assert.match(triceps.note, /Трехглавая мышца/);
});
