// Unit tests of the answer checker on small invented records. Written before the code.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkAnswer, gradeOf, identify, prepare } from "./check.ts";
import { makeNeighbours, withinOneEdit } from "./edit.ts";
import { fold } from "./fold.ts";
import { buildIndex } from "./index.ts";

const rec = (
  id: string,
  la: string,
  en: string,
  ru: string,
  printedLatin: string,
  alt?: string[],
) => ({
  id,
  names: {
    la: { text: la },
    en: { text: en },
    ru: { text: ru, printedLatin, ...(alt ? { alt } : {}) },
  },
});

const records = [
  rec(
    "abd-long",
    "Musculus abductor pollicis longus",
    "Abductor pollicis longus muscle",
    "Длинная мышца, отводящая большой палец кисти",
    "M. abductor pollicis longus",
  ),
  rec(
    "abd-brev",
    "Musculus abductor pollicis brevis",
    "Abductor pollicis brevis muscle",
    "Короткая мышца, отводящая большой палец кисти",
    "M. abductor pollicis brevis",
  ),
  rec(
    "add-poll",
    "Musculus adductor pollicis",
    "Adductor pollicis muscle",
    "Мышца, приводящая большой палец кисти",
    "M. adductor pollicis",
  ),
  rec(
    "sternalis",
    "(Musculus sternalis)",
    "(Sternalis muscle)",
    "Грудинная мышца",
    "(M. sternalis)",
  ),
  rec(
    "lumb-hand",
    "Musculi lumbricales manus",
    "Lumbrical muscles of hand",
    "Червеобразные мышцы",
    "Mm. lumbricales",
  ),
  rec(
    "lumb-foot",
    "Musculi lumbricales pedis",
    "Lumbrical muscles of foot",
    "Червеобразные мышцы",
    "Mm. lumbricales",
  ),
  rec(
    "deltoid",
    "Musculus deltoideus",
    "Deltoid muscle",
    "Дельтовидная мышца",
    "M. deltoideus",
  ),
  rec(
    "coccygeus",
    "Musculus coccygeus",
    "Coccygeus muscle",
    "Седалищно-копчиковая мышца",
    "M. ischiococcygeus; M. coccygeus",
    ["копчиковая мышца"],
  ),
  rec(
    "rhomb-maj",
    "Musculus rhomboideus major",
    "Rhomboid major muscle",
    "Большая ромбовидная мышца",
    "M. rhomboideus major",
  ),
  rec(
    "rhomb-min",
    "Musculus rhomboideus minor",
    "Rhomboid minor muscle",
    "Малая ромбовидная мышца",
    "M. rhomboideus minor",
  ),
  rec(
    "cremaster",
    "Cremaster",
    "Cremaster",
    "Мышца, поднимающая яичко",
    "M. cremaster (male)",
  ),
  rec(
    "fds",
    "Flexor superficialis digitorum",
    "Flexor digitorum superficialis",
    "Поверхностный сгибатель пальцев",
    "M. flexor digitorum superficialis",
  ),
  rec(
    "biceps-arm",
    "Musculus biceps brachii",
    "Biceps brachii muscle",
    "Двуглавая мышца плеча",
    "M. biceps brachii",
  ),
  rec(
    "biceps-leg",
    "Musculus biceps femoris",
    "Biceps femoris muscle",
    "Двуглавая мышца бедра",
    "M. biceps femoris",
  ),
  rec(
    "sartorius",
    "Musculus sartorius",
    "Sartorius muscle",
    "Портняжная мышца",
    "M. sartorius",
  ),
  rec("masseter", "Masseter", "Masseter", "Жевательная мышца", "M. masseter"),
  rec(
    "pubo",
    "Musculus puboanalis",
    "Pubo-analis muscle",
    "Лобково-заднепроходная мышца",
    "M. puboanalis",
  ),
  rec(
    "ani",
    "Musculus levator ani",
    "Levator ani muscle",
    "Мышца, поднимающая задний проход",
    "M. levator ani",
  ),
  rec("bucc", "Bucinator", "Bucinator", "Щечная мышца", "M. buccinator"),
  rec(
    "teres-maj",
    "Musculus teres major",
    "Teres major muscle",
    "Большая круглая мышца",
    "M. teres major",
  ),
  rec(
    "teres-min",
    "Musculus teres minor",
    "Teres minor muscle",
    "Малая круглая мышца",
    "M. teres minor",
  ),
  rec(
    "iliac-a",
    "Musculus iliocostalis lumborum",
    "Iliocostalis lumborum muscle",
    "Подвздошно-реберная мышца поясницы",
    "M. iliocostalis lumborum",
  ),
  rec(
    "iliac-b",
    "Musculus iliocostalis thoracis",
    "Iliocostalis thoracis muscle",
    "Подвздошно-реберная мышца груди",
    "M. iliocostalis thoracis",
  ),
];
const index = buildIndex(records);
const ask = (id: string, text: string) => checkAnswer(index, id, text);
/** A field of a result, whatever its kind. */
const field = (id: string, text: string, name: string) =>
  (ask(id, text) as unknown as Record<string, unknown>)[name];

test("fold: case, e-diaeresis, breve, dashes, quotes, stops and spaces", () => {
  assert.equal(fold("Ёлка"), fold("елка"));
  assert.equal(fold("и\u0306"), fold("й"));
  assert.equal(fold("Pubo\u2013analis"), fold("pubo-analis"));
  assert.equal(fold("Pubo\u2011analis"), fold("pubo-analis"));
  assert.equal(fold("M.\u00a0deltoideus"), fold("m  deltoideus"));
  assert.equal(fold("m.deltoideus"), fold("m deltoideus"));
  assert.equal(fold("Mm\u200b.\tdeltoideus"), fold("mm deltoideus"));
  assert.equal(fold("o'brien"), fold("obrien"));
  assert.equal(fold("o\u2019brien"), fold("obrien"));
  assert.equal(fold("a,b;c"), "a b c");
});

test("right: main name in each language, with language and how", () => {
  assert.deepEqual(ask("deltoid", "Musculus deltoideus"), {
    kind: "right",
    how: "main",
    lang: "la",
    langs: ["la"],
    reordered: false,
  });
  assert.deepEqual(ask("deltoid", "Deltoid muscle"), {
    kind: "right",
    how: "main",
    lang: "en",
    langs: ["en"],
    reordered: false,
  });
  assert.deepEqual(ask("deltoid", "Дельтовидная мышца"), {
    kind: "right",
    how: "main",
    lang: "ru",
    langs: ["ru"],
    reordered: false,
  });
});

test("right: case, e-diaeresis, spaces and punctuation do not matter", () => {
  assert.equal(ask("deltoid", "  DELTOIDEUS  ").kind, "right");
  assert.equal(ask("deltoid", "m.deltoideus").kind, "right");
  assert.equal(ask("deltoid", "дельтовидная   мышца.").kind, "right");
  assert.equal(ask("coccygeus", "СЕДАЛИЩНО КОПЧИКОВАЯ МЫШЦА").kind, "right");
  assert.equal(
    ask("coccygeus", "седалищно\u2013копчиковая мышца").kind,
    "right",
  );
  assert.equal(ask("coccygeus", "седалищнокопчиковая").kind, "right");
  assert.equal(
    ask("coccygeus", "седалищно-копчиковая мы\u0448ца").kind,
    "right",
  );
});

test("right: e and e-diaeresis, and the breve typed as a separate mark", () => {
  const r = buildIndex([
    rec("x", "Latin one", "English one", "Подъёмная мышца", "M. latin one"),
    rec("y", "Latin two", "English two", "Длинный сгибатель", "M. latin two"),
  ]);
  assert.equal(checkAnswer(r, "x", "подъемная мышца").kind, "right");
  assert.equal(checkAnswer(r, "x", "ПОДЪЁМНАЯ").kind, "right");
  assert.equal(checkAnswer(r, "y", "Длинныи\u0306 сгибатель").kind, "right");
  assert.equal(checkAnswer(r, "y", "длинный сгибатель").kind, "right");
});

test("right: musculus, m, mm, muscle and the Russian word for muscle are optional", () => {
  for (const t of [
    "Musculus deltoideus",
    "M. deltoideus",
    "deltoideus",
    "deltoid",
    "deltoid muscle",
    "Muscle deltoid",
    "дельтовидная",
    "Дельтовидная мышца",
  ]) {
    assert.equal(ask("deltoid", t).kind, "right", t);
  }
  assert.equal(ask("lumb-hand", "Musculi lumbricales manus").kind, "right");
  assert.equal(ask("lumb-hand", "lumbricales manus").kind, "right");
  assert.equal(ask("lumb-foot", "Lumbrical muscles of foot").kind, "right");
});

test("right: synonym from printedLatin and from alt, with how = synonym", () => {
  assert.deepEqual(ask("coccygeus", "M. ischiococcygeus"), {
    kind: "right",
    how: "synonym",
    lang: "la",
    langs: ["la"],
    reordered: false,
  });
  assert.equal(
    field("coccygeus", "копчиковая мышца", "how") === "synonym",
    true,
  );
  assert.equal(
    field("coccygeus", "Musculus coccygeus", "how") === "main",
    true,
  );
  assert.equal(ask("fds", "M. flexor digitorum superficialis").kind, "right");
  assert.equal(ask("fds", "Flexor superficialis digitorum").kind, "right");
});

test("right: brackets are optional, and a bracketed part may be left out", () => {
  assert.equal(ask("sternalis", "Musculus sternalis").kind, "right");
  assert.equal(ask("sternalis", "(Musculus sternalis)").kind, "right");
  assert.equal(ask("sternalis", "sternalis").kind, "right");
  assert.equal(ask("cremaster", "M. cremaster (male)").kind, "right");
  assert.equal(ask("cremaster", "M. cremaster").kind, "right");
  assert.equal(ask("cremaster", "cremaster male").kind, "right");
});

test("right: hyphens as hyphen, space or nothing", () => {
  for (const t of [
    "Pubo-analis muscle",
    "pubo analis",
    "puboanalis",
    "Pubo\u2010analis",
  ]) {
    assert.equal(ask("pubo", t).kind, "right", t);
  }
  assert.equal(ask("pubo", "лобково заднепроходная").kind, "right");
});

test("right: Latin letters typed for Cyrillic ones and the reverse", () => {
  assert.equal(ask("coccygeus", "ceдaлищнo-кoпчикoвaя мышцa").kind, "right");
  assert.equal(ask("deltoid", "Дельтовидная мышца").kind, "right");
  assert.equal(ask("deltoid", "dеltоidеus").kind, "right");
  assert.equal(field("deltoid", "dеltоidеus", "lang"), "la");
});

test("right: another word order where the words name one muscle", () => {
  const r = ask("fds", "digitorum flexor superficialis");
  assert.equal(r.kind, "right");
  assert.equal((r as { reordered: boolean }).reordered, true);
  assert.equal(ask("abd-long", "longus abductor pollicis").kind, "right");
  assert.equal(ask("deltoid", "мышца дельтовидная").kind, "right");
});

test("right: one typo, any kind, in a long word", () => {
  for (const t of [
    "deltoideuss",
    "deltoidus",
    "deltodieus",
    "deltoixeus",
    "sartoruis",
    "sartorus",
  ]) {
    const id = t.startsWith("sar") ? "sartorius" : "deltoid";
    const r = ask(id, t);
    assert.equal(r.kind, "right", t);
    assert.equal((r as { how: string }).how, "typo", t);
  }
  assert.equal(ask("deltoid", "дельтовидная мышцв").kind, "right");
  assert.equal(ask("deltoid", "дельтовидная мшыца").kind, "right");
});

test("a typo in the word for muscle counts as the one typo", () => {
  assert.equal(field("deltoid", "musculs deltoideus", "how"), "typo");
  assert.equal(ask("deltoid", "musculs deltoideus").kind, "right");
});

test("not forgiven: two typos, a short word, a missing space", () => {
  assert.equal(ask("deltoid", "deltoidxuz").kind, "unrecognised");
  assert.equal(ask("deltoid", "dltoideuss").kind, "unrecognised");
  assert.equal(ask("deltoid", "musculs deltoideuss").kind, "unrecognised");
  assert.equal(ask("iliac-a", "iliocostalis lumboru").kind, "right");
  assert.equal(ask("iliac-a", "iliocostalislumborum").kind, "unrecognised");
  assert.equal(ask("cremaster", "cremastr").kind, "right");
  assert.equal(ask("sternalis", "stern").kind, "unrecognised");
  assert.equal(ask("ani", "levator anu").kind, "right");
  assert.equal(ask("ani", "an").kind, "unrecognised");
  assert.equal(ask("ani", "ani").kind, "unrecognised");
  assert.equal(ask("ani", "levator ani").kind, "right");
});

test("never mixed up: abductor and adductor, longus and brevis, major and minor", () => {
  const a = ask("abd-long", "adductor pollicis longus");
  assert.notEqual(a.kind, "right");
  assert.equal(ask("add-poll", "abductor pollicis").kind, "unrecognised");
  const b = ask("abd-long", "abductor pollicis brevis");
  assert.deepEqual(b, {
    kind: "other",
    ids: ["abd-brev"],
    how: "main",
    lang: "la",
    langs: ["la", "en"],
  });
  assert.equal(ask("abd-brev", "abductor pollicis longus").kind, "other");
  assert.equal(ask("rhomb-maj", "rhomboideus minor").kind, "other");
  assert.equal(ask("rhomb-min", "rhomboideus mijor").kind, "nearly");
  assert.equal(
    (ask("rhomb-min", "rhomboideus mijor") as { reason: string }).reason,
    "typo-fits-several",
  );
  assert.equal(ask("rhomb-maj", "rhomboideus mijor").kind, "nearly");
  assert.equal(ask("deltoid", "rhomboideus mijor").kind, "unrecognised");
});

test("a typo of one muscle's name does not reach another by a hidden crossing", () => {
  assert.equal(ask("abd-long", "abductor pollicis longu").kind, "right");
  assert.equal(ask("abd-brev", "abductor pollicis longu").kind, "other");
  assert.equal(
    (ask("abd-brev", "abductor pollicis longu") as { how: string }).how,
    "typo",
  );
  assert.notEqual(ask("add-poll", "abductor pollicis longu").kind, "right");
});

test("shared names: nearly when asked, other with both ids when not", () => {
  const r = ask("lumb-hand", "Червеобразные мышцы");
  assert.deepEqual(r, {
    kind: "nearly",
    reason: "shared-name",
    ids: ["lumb-hand", "lumb-foot"],
    how: "main",
    lang: "ru",
    langs: ["ru"],
  });
  assert.equal(ask("lumb-foot", "червеобразные").kind, "nearly");
  assert.equal(ask("lumb-foot", "Mm. lumbricales").kind, "nearly");
  assert.equal(
    (ask("lumb-foot", "червеобразные мышцы") as { reason: string }).reason,
    "shared-name",
  );
  const o = ask("deltoid", "Червеобразные мышцы");
  assert.deepEqual(o, {
    kind: "other",
    ids: ["lumb-hand", "lumb-foot"],
    how: "main",
    lang: "ru",
    langs: ["ru"],
  });
  assert.equal(ask("lumb-hand", "Червеобразные мышци").kind, "nearly");
  assert.equal(ask("lumb-hand", "lumbricales manus").kind, "right");
});

test("another muscle: its id, and a typo of another muscle's name", () => {
  assert.deepEqual(ask("deltoid", "Musculus sartorius"), {
    kind: "other",
    ids: ["sartorius"],
    how: "main",
    lang: "la",
    langs: ["la", "en"],
  });
  const t = ask("deltoid", "sartoruis");
  assert.deepEqual(t, {
    kind: "other",
    ids: ["sartorius"],
    how: "typo",
    lang: "la",
    langs: ["la", "en"],
  });
});

test("a name in two languages lists both", () => {
  const r = ask("masseter", "masseter") as { langs: string[]; lang: string };
  assert.deepEqual(r.langs, ["la", "en"]);
  assert.equal(r.lang, "la");
});

test("not recognised keeps the text as typed", () => {
  assert.deepEqual(ask("deltoid", "  quadriceps?  "), {
    kind: "unrecognised",
    text: "  quadriceps?  ",
  });
  assert.deepEqual(ask("deltoid", ""), { kind: "unrecognised", text: "" });
  assert.deepEqual(ask("deltoid", "muscle"), {
    kind: "unrecognised",
    text: "muscle",
  });
  assert.deepEqual(ask("deltoid", "x".repeat(500)), {
    kind: "unrecognised",
    text: "x".repeat(500),
  });
});

test("part of a name: nearly, and says if others fit too", () => {
  assert.deepEqual(ask("sartorius", "sartor"), {
    kind: "unrecognised",
    text: "sartor",
  });
  assert.deepEqual(ask("biceps-arm", "biceps"), {
    kind: "nearly",
    reason: "part-fits-several",
    ids: ["biceps-arm", "biceps-leg"],
  });
  assert.deepEqual(ask("biceps-arm", "biceps brachii"), {
    kind: "right",
    how: "main",
    lang: "la",
    langs: ["la", "en"],
    reordered: false,
  });
  assert.deepEqual(ask("abd-long", "abductor longus"), {
    kind: "nearly",
    reason: "part-of-name",
    ids: ["abd-long"],
  });
  assert.equal(ask("deltoid", "biceps").kind, "unrecognised");
});

test("the words that tell muscles apart are found from the data", () => {
  const d = index.discriminators;
  for (const w of ["longus", "brevis", "major", "minor", "manus", "pedis"])
    assert.ok(d.has(w), w);
  assert.ok(!d.has("deltoideus"));
});

test("an order that names several muscles is not guessed", () => {
  const r = buildIndex([
    rec(
      "p",
      "Alpha beta gammax",
      "Alpha beta gammax",
      "Первая вторая",
      "M. alpha beta gammax",
    ),
    rec(
      "q",
      "Gammax alpha beta",
      "Gammax beta alpha",
      "Вторая первая",
      "M. gammax alpha beta",
    ),
  ]);
  assert.equal(checkAnswer(r, "p", "alpha beta gammax").kind, "right");
  assert.equal(checkAnswer(r, "q", "beta gammax alpha").kind, "nearly");
  assert.equal(
    (checkAnswer(r, "q", "beta gammax alpha") as { reason: string }).reason,
    "order-fits-several",
  );
});

test("identify: no asked muscle, a stage and the muscles named", () => {
  const i = identify(index, "Червеобразные мышцы");
  assert.equal(i.stage, "exact");
  assert.deepEqual(i.ids, ["lumb-hand", "lumb-foot"]);
  assert.equal(identify(index, "nothing at all").stage, "none");
});

test("grades: right and typo are right, nearly is nearly, the rest is wrong", () => {
  assert.equal(gradeOf(ask("deltoid", "deltoideus")), "right");
  assert.equal(gradeOf(ask("deltoid", "deltoideuss")), "right");
  assert.equal(gradeOf(ask("lumb-hand", "червеобразные")), "nearly");
  assert.equal(gradeOf(ask("biceps-arm", "biceps")), "nearly");
  assert.equal(gradeOf(ask("deltoid", "sartorius")), "wrong");
  assert.equal(gradeOf(ask("deltoid", "xyz")), "wrong");
});

test("an unknown asked id is an error", () => {
  assert.throws(() => ask("nope", "deltoideus"), RangeError);
});

test("edit helpers: one-letter edits and neighbours", () => {
  assert.equal(withinOneEdit("abc", "abc"), false);
  assert.equal(withinOneEdit("abc", "abd"), true);
  assert.equal(withinOneEdit("abc", "ab"), true);
  assert.equal(withinOneEdit("abc", "abcd"), true);
  assert.equal(withinOneEdit("abc", "acb"), true);
  assert.equal(withinOneEdit("abcd", "acbd"), true);
  assert.equal(withinOneEdit("abc", "xyz"), false);
  assert.equal(withinOneEdit("abc", "bca"), false);
  assert.equal(withinOneEdit("abcd", "abdc"), true);
  assert.equal(withinOneEdit("abcdef", "abxdey"), false);
  const n = makeNeighbours(["abductor", "adductor", "longus"]);
  assert.deepEqual(n("abductr"), ["abductor"]);
  assert.deepEqual(n("adductor"), ["abductor"]);
  assert.deepEqual(n("longu"), ["longus"]);
  assert.deepEqual(n("zz"), []);
  assert.deepEqual(n("abdactor"), ["abductor"]);
  assert.deepEqual(n("longus"), []);
});

test("brackets typed by the learner keep their words", () => {
  assert.equal(ask("abd-long", "abductor pollicis (longus)").kind, "right");
  assert.equal(ask("abd-long", "abductor pollicis (brevis)").kind, "other");
  assert.equal(ask("abd-long", "abductor pollicis (longu)").kind, "right");
  assert.equal(ask("abd-brev", "abductor pollicis (longu)").kind, "other");
  assert.equal(
    ask("biceps-arm", "biceps brachii (biceps femoris)").kind,
    "unrecognised",
  );
  assert.equal(ask("sternalis", "(Musculus sternalis)").kind, "right");
});

test("a typo is repaired when every repair of the whole answer leads to one muscle", () => {
  assert.deepEqual(ask("bucc", "buccnator"), {
    kind: "right",
    how: "typo",
    lang: "la",
    langs: ["la", "en"],
    reordered: false,
  });
  assert.equal(ask("bucc", "bucinatr").kind, "right");
  assert.equal(ask("teres-maj", "teres mijor").kind, "nearly");
  assert.deepEqual((ask("teres-maj", "teres mijor") as { ids: string[] }).ids, [
    "teres-maj",
    "teres-min",
  ]);
  assert.equal(ask("deltoid", "teres mijor").kind, "unrecognised");
  // Only one of two neighbours of the typed word makes a muscle: that is one muscle.
  assert.equal(ask("abd-long", "abductor pollicis longos").kind, "right");
});

test("a repaired word also gets the word-order rule", () => {
  assert.deepEqual(ask("fds", "digitorum flexro superficialis"), {
    kind: "right",
    how: "typo",
    lang: "la",
    langs: ["la", "en"],
    reordered: true,
  });
  assert.equal(
    (ask("fds", "flexro digitorum superficialis") as { reordered: boolean })
      .reordered,
    false,
  );
});

test("invisible characters: U+200B breaks a word, the others are not there", () => {
  assert.equal(ask("deltoid", "Musculus\u200bdeltoideus").kind, "right");
  assert.equal(ask("biceps-arm", "biceps\u200bbrachii").kind, "right");
  for (const m of ["\u00ad", "\u200c", "\u200d", "\u2060", "\ufeff"])
    assert.equal(ask("deltoid", `delto${m}ideus`).kind, "right");
  assert.equal(fold("a\u200bb"), "a b");
  assert.equal(fold("a\u00adb"), "ab");
});

test("the number of readings is bounded before they are built", () => {
  for (const t of ["a-b ".repeat(50), "a-".repeat(100), "x-y-z-".repeat(30)]) {
    assert.ok(prepare(t).length <= 2);
    assert.equal(ask("deltoid", t).kind, "unrecognised");
  }
  assert.equal(prepare("pubo-analis").length, 2);
  assert.equal(prepare("Musculus deltoideus").length, 1);
});

test("the ids of a result agree with its reason", () => {
  for (const t of [
    "biceps",
    "червеобразные",
    "teres mijor",
    "abductor longus",
    "Червеобразные мышцы",
    "lumbricales",
  ])
    for (const r of records) {
      const x = ask(r.id, t);
      if (x.kind !== "nearly") continue;
      if (x.reason === "part-of-name") assert.equal(x.ids.length, 1);
      else assert.ok(x.ids.length >= 2, `${t} ${JSON.stringify(x)}`);
    }
});

test("the index states its size", () => {
  assert.ok(index.stats.forms > 0);
  assert.ok(index.stats.keys > 0);
  assert.ok(index.stats.words > 0);
});
