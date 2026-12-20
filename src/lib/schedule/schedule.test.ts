// Unit tests for the review schedule. Expected numbers are written out on purpose: a change to a
// constant or to the library must show up here as a failing test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { URGENCY_DAYS } from "./constants.ts";
import { dayNumber } from "./day.ts";
import {
  buildSession,
  correct,
  correctionItems,
  type DailyState,
  emptyState,
  type Grade,
  type ItemState,
  parseState,
  review,
  type ScheduleState,
  STANDARD_LIMITS,
} from "./index.ts";
import { limitsForReviewMinutes, lostItems, simulate } from "./simulate.ts";

const T = 20000;
const KINDS = ["origin", "insertion", "nerve", "artery", "action", "clinical"];
const id = (n: number) => `ta2-${2000 + Math.floor(n / 6)}/${KINDS[n % 6]}-1`;
const catalogue = (n: number) => Array.from({ length: n }, (_, i) => id(i));
const roundTrip = (s: ScheduleState) =>
  parseState(JSON.parse(JSON.stringify(s)));

/** A well-formed item last seen on `last` with a given interval. */
function item(interval: number, last: number, extra: Partial<ItemState> = {}) {
  return {
    stability: Math.max(1, interval),
    difficulty: 5,
    interval,
    due: last + interval,
    first: last,
    last,
    wrong: 0,
    unknown: 0,
    ...extra,
  } satisfies ItemState;
}

/** A state with the given items and an empty day record. */
function stateOf(
  items: Record<string, ItemState>,
  daily: Partial<DailyState> = {},
): ScheduleState {
  const last = Math.max(0, ...Object.values(items).map((v) => v.last));
  return {
    version: 1,
    items,
    daily: { day: last, corrections: 0, missed: [], ...daily },
  };
}

/** Reviews of seen items and new items met on the recorded day, counted from the items. */
function doneToday(state: ScheduleState) {
  const day = state.daily.day;
  const mine = Object.values(state.items).filter((v) => v.last === day);
  return {
    reviews: mine.filter((v) => v.first < day).length,
    introduced: mine.filter((v) => v.first === day).length,
  };
}

/** Every item the tests use. */
const ALL = catalogue(600);

/** `n` items, each due `lateBy` days before `today`, all with the given interval. */
function pile(n: number, interval: number, lateBy: number, today: number) {
  const items: Record<string, ItemState> = {};
  for (let i = 0; i < n; i++)
    items[id(i)] = item(interval, today - lateBy - interval);
  return stateOf(items);
}

/** Small seeded generator, so the property tests repeat. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (s: ScheduleState, itemId: string) => {
  const v = s.items[itemId];
  assert.ok(v, `no item ${itemId}`);
  return v;
};

/**
 * Asserts that `shown` is the start of a cyclic rotation of `order`: it begins at some item of
 * `order` and goes on in that order, wrapping round at the end.
 */
function assertRotationOf(order: string[], shown: string[], what: string) {
  assert.ok(shown.length <= order.length, `${what}: too many items`);
  if (shown.length === 0) return;
  const start = order.indexOf(shown[0] as string);
  assert.ok(start >= 0, `${what}: ${shown[0]} is not in the order`);
  const expected = [...order.slice(start), ...order.slice(0, start)].slice(
    0,
    shown.length,
  );
  assert.deepEqual(shown, expected, `${what}: not a rotation of the order`);
}

/** Answers the due and new items of a session in order, then its corrections. */
function answerSession(
  state: ScheduleState,
  cat: string[],
  today: number,
  grade: (itemId: string) => Grade,
  correctionGrade: Grade = "right",
) {
  const s = buildSession({ state, catalogue: cat, today });
  let next = state;
  for (const itemId of [...s.due, ...s.newItems])
    next = review(next, itemId, grade(itemId), today);
  const fixes = correctionItems(next, today, cat);
  for (const itemId of fixes)
    next = correct(next, itemId, correctionGrade, today);
  return { state: next, session: s, corrections: fixes };
}

// --- The budgets, pinned ---------------------------------------------------

test("the daily budgets are the ones in decision 0005", () => {
  assert.deepEqual(STANDARD_LIMITS, {
    reviewCap: 48,
    newCap: 18,
    correctionCap: 12,
    newPauseAbove: 24,
  });
  assert.deepEqual(limitsForReviewMinutes(12), {
    reviewCap: 72,
    newCap: 18,
    correctionCap: 12,
    newPauseAbove: 36,
  });
  assert.deepEqual(limitsForReviewMinutes(15), {
    reviewCap: 90,
    newCap: 18,
    correctionCap: 12,
    newPauseAbove: 45,
  });
  assert.equal(URGENCY_DAYS, 14);
});

test("bad example: limits that are not whole, finite, in range or consistent are refused everywhere", () => {
  const ok = { reviewCap: 10, newCap: 5, correctionCap: 3, newPauseAbove: 5 };
  const bad: Array<[string, unknown]> = [
    ["negative cap", { ...ok, reviewCap: -1 }],
    ["Infinity", { ...ok, reviewCap: Number.POSITIVE_INFINITY }],
    ["NaN", { ...ok, newCap: Number.NaN }],
    ["fraction", { ...ok, reviewCap: 2.5 }],
    ["too large", { ...ok, reviewCap: 100_000 }],
    ["pause above the cap", { ...ok, newPauseAbove: 11 }],
    ["negative pause", { ...ok, newPauseAbove: -1 }],
    ["negative corrections", { ...ok, correctionCap: -1 }],
    ["string", { ...ok, newCap: "18" }],
    ["missing field", { reviewCap: 10, newCap: 5, correctionCap: 3 }],
    ["extra field", { ...ok, fairSlots: 1 }],
    ["not an object", null],
  ];
  for (const [name, limits] of bad) {
    const limitsArg = limits as typeof STANDARD_LIMITS;
    assert.throws(
      () =>
        buildSession({
          state: emptyState(),
          catalogue: catalogue(3),
          today: T,
          limits: limitsArg,
        }),
      RangeError,
      name,
    );
    assert.throws(
      () => correctionItems(emptyState(), T, catalogue(3), limitsArg),
      RangeError,
      name,
    );
  }
  assert.throws(() => limitsForReviewMinutes(Number.NaN), RangeError);
  assert.throws(() => limitsForReviewMinutes(-5), RangeError);
  assert.throws(() => limitsForReviewMinutes(0.5), RangeError);
  assert.throws(
    () => limitsForReviewMinutes(Number.POSITIVE_INFINITY),
    RangeError,
  );
  // The smallest accepted budget still works and still serves the oldest item first.
  const tiny = limitsForReviewMinutes(1);
  assert.deepEqual(tiny, {
    reviewCap: 6,
    newCap: 18,
    correctionCap: 12,
    newPauseAbove: 3,
  });
});

// --- Days --------------------------------------------------------------------

test("a day begins at 04:00 local time", () => {
  const midnightUtc = Date.UTC(2026, 11, 20, 0, 0);
  assert.equal(
    dayNumber(midnightUtc + 3 * 3600e3, 0),
    dayNumber(midnightUtc - 3600e3, 0),
  );
  assert.equal(
    dayNumber(midnightUtc + 4 * 3600e3, 0),
    dayNumber(midnightUtc - 3600e3, 0) + 1,
  );
  assert.equal(dayNumber(Date.UTC(2026, 11, 20, 4, 0), 0), 20807);
});

test("the offset moves the day boundary", () => {
  const t = Date.UTC(2026, 11, 20, 22, 0);
  // 22:00 UTC is 01:00 the next day at +180: still the day before the night.
  assert.equal(dayNumber(t, 180), dayNumber(t, 0));
  // At +300 it is 03:00 and still before 04:00. At +360 it is 04:00 and the next day begins.
  assert.equal(dayNumber(t, 360), dayNumber(t, 0) + 1);
});

test("zones far apart can differ by two schedule days", () => {
  const t = Date.UTC(2026, 11, 20, 15, 0);
  assert.equal(dayNumber(t, 840) - dayNumber(t, -720), 2);
});

test("bad example: an invalid time or offset is refused", () => {
  assert.throws(() => dayNumber(Number.NaN, 0), RangeError);
  assert.throws(() => dayNumber(Number.POSITIVE_INFINITY, 0), RangeError);
  assert.throws(() => dayNumber(Number.MAX_VALUE, 0), RangeError);
  assert.throws(() => dayNumber(-1e15, 0), RangeError);
  assert.throws(() => dayNumber(0, 900), RangeError);
  assert.throws(() => dayNumber(0, Number.NaN), RangeError);
  assert.throws(
    () => dayNumber("2026-12-20" as unknown as number, 0),
    RangeError,
  );
});

// --- One item: first answers and growth ------------------------------------

test("first answers: right is seen in 2 days, nearly and misses tomorrow", () => {
  const first = (g: Grade) => at(review(emptyState(), id(0), g, T), id(0));
  assert.equal(first("right").interval, 2);
  assert.equal(first("nearly").interval, 1);
  assert.equal(first("wrong").interval, 1);
  assert.equal(first("unknown").interval, 1);
  assert.equal(first("right").due, T + 2);
  assert.equal(first("wrong").due, T + 1);
});

test("right answers on time grow the interval by a fixed series, then stop at 180", () => {
  let s = review(emptyState(), id(0), "right", T);
  const seen = [at(s, id(0)).interval];
  for (let k = 0; k < 6; k++) {
    s = review(s, id(0), "right", at(s, id(0)).due);
    seen.push(at(s, id(0)).interval);
  }
  assert.deepEqual(seen, [2, 11, 46, 163, 180, 180, 180]);
});

test("nearly answers on time grow the interval a little less, every time", () => {
  let s = review(emptyState(), id(0), "right", T);
  const seen = [at(s, id(0)).interval];
  for (let k = 0; k < 8; k++) {
    s = review(s, id(0), "nearly", at(s, id(0)).due);
    seen.push(at(s, id(0)).interval);
  }
  assert.deepEqual(seen, [2, 8, 19, 36, 57, 81, 107, 135, 163]);
});

test("nearly never leaves an item stuck: strict growth from 1 and 2 days up to the ceiling", () => {
  for (const start of ["nearly", "wrong"] as Grade[]) {
    let s = review(emptyState(), id(0), start, T);
    let prev = at(s, id(0)).interval;
    assert.equal(prev, 1);
    for (let k = 0; k < 40 && prev < 180; k++) {
      s = review(s, id(0), "nearly", at(s, id(0)).due);
      const now = at(s, id(0)).interval;
      assert.ok(now > prev, `step ${k}: ${prev} -> ${now}`);
      prev = now;
    }
    assert.equal(prev, 180, "reaches the ceiling");
  }
});

test("a late right answer grows more than an on-time one", () => {
  const base = stateOf({ [id(0)]: item(10, T) });
  const iv = (day: number) =>
    at(review(base, id(0), "right", day), id(0)).interval;
  assert.equal(iv(T + 10), 32);
  assert.ok(iv(T + 20) > iv(T + 10));
  assert.ok(iv(T + 5) < iv(T + 10));
});

test("the interval never passes 180", () => {
  const s = review(stateOf({ [id(0)]: item(180, T) }), id(0), "right", T + 999);
  assert.equal(at(s, id(0)).interval, 180);
});

test("right and nearly grow every interval below the ceiling, and nearly never more than right", () => {
  const random = rng(5);
  for (let k = 0; k < 600; k++) {
    const interval = 1 + Math.floor(random() * 179);
    const delay = Math.floor(random() * 2.5 * interval);
    const base = stateOf({
      [id(0)]: item(interval, T, { difficulty: 1 + random() * 9 }),
    });
    const day = T + delay;
    const iv = (g: Grade) => at(review(base, id(0), g, day), id(0)).interval;
    assert.ok(iv("right") > interval, `right ${interval}/${delay}`);
    assert.ok(iv("nearly") > interval, `nearly ${interval}/${delay}`);
    assert.ok(iv("nearly") <= iv("right"), `order ${interval}/${delay}`);
    assert.equal(iv("wrong"), 1);
    assert.equal(iv("unknown"), 1);
  }
});

// --- One item: misses -------------------------------------------------------

test("a miss on a mature item brings it back tomorrow, at 40, 90 or 180 days", () => {
  for (const interval of [40, 90, 180]) {
    for (const g of ["wrong", "unknown"] as Grade[]) {
      const s = review(
        stateOf({ [id(0)]: item(interval, T) }),
        id(0),
        g,
        T + interval,
      );
      assert.equal(at(s, id(0)).interval, 1, `${g} at ${interval}`);
      assert.equal(at(s, id(0)).due, T + interval + 1);
    }
  }
});

test("wrong and I don't know give exactly the same schedule, and only the counters differ", () => {
  const random = rng(9);
  for (let k = 0; k < 200; k++) {
    const interval = 1 + Math.floor(random() * 180);
    const base = stateOf({ [id(0)]: item(interval, T) });
    const day = T + Math.floor(random() * 2 * interval);
    const w = at(review(base, id(0), "wrong", day), id(0));
    const u = at(review(base, id(0), "unknown", day), id(0));
    const { wrong: w1, unknown: u1, ...wRest } = w;
    const { wrong: w2, unknown: u2, ...uRest } = u;
    assert.deepEqual(wRest, uRest);
    assert.deepEqual([w1, u1, w2, u2], [1, 0, 0, 1]);
  }
  const first = (g: Grade) => at(review(emptyState(), id(0), g, T), id(0));
  assert.equal(first("wrong").stability, first("unknown").stability);
});

test("after a miss the next right answer grows from the reduced memory, not from the old interval", () => {
  let s = review(stateOf({ [id(0)]: item(180, T) }), id(0), "wrong", T + 180);
  s = review(s, id(0), "right", at(s, id(0)).due);
  const v = at(s, id(0));
  assert.ok(v.interval > 1 && v.interval < 180, `interval ${v.interval}`);
});

test("the worked examples of decision 0005 come out as written there", () => {
  /** Answers on the due day, every time, and returns the item after the last answer. */
  const after = (grades: Grade[]) => {
    let state = emptyState();
    let day = T;
    for (const g of grades) {
      state = review(state, id(0), g, day);
      day = at(state, id(0)).due;
    }
    return at(state, id(0));
  };
  const right = (n: number): Grade[] => Array(n).fill("right");
  // Five right answers, a miss and a right answer: 8 days, not 9.
  assert.equal(after([...right(5), "wrong", "right"]).interval, 8);
  assert.equal(after([...right(5), "unknown", "right"]).interval, 8);
  // The miss itself is a forced one day, whatever the item had reached.
  assert.equal(after([...right(5), "wrong"]).interval, 1);
  assert.equal(after([...right(5)]).interval, 180);
  // "Nearly" is never longer than "right".
  assert.equal(after([...right(5), "wrong", "nearly"]).interval, 7);
  // After 500 right answers, a miss and a right answer: 24 days.
  assert.equal(after([...right(500), "wrong", "right"]).interval, 24);
  // Eight misses in a row: stability 0.0087, still due tomorrow.
  const eight = after(Array(8).fill("wrong"));
  assert.equal(eight.stability.toFixed(4), "0.0087");
  assert.equal(eight.interval, 1);
  // "Nearly" moves difficulty from 2.118 up to 4.753 in the middle, and from 9.978 down to 9.971.
  const middle = after(["right", "nearly"]);
  assert.equal(
    at(review(emptyState(), id(0), "right", T), id(0)).difficulty.toFixed(3),
    "2.118",
  );
  assert.equal(middle.difficulty.toFixed(3), "4.753");
  const top = after([...Array(10).fill("wrong"), "nearly"]);
  assert.equal(top.difficulty.toFixed(3), "9.971");
});

test("review returns a new state, and leaves the old one and other items alone", () => {
  const before = stateOf({ [id(1)]: item(5, T), [id(2)]: item(7, T) });
  const frozen = JSON.stringify(before);
  const after = review(before, id(1), "wrong", T + 5);
  assert.equal(JSON.stringify(before), frozen);
  assert.deepEqual(after.items[id(2)], before.items[id(2)]);
});

test("the schedule is deterministic: the same answers give the same state", () => {
  const run = () => {
    let s = emptyState();
    for (const [g, d] of [
      ["right", 0],
      ["right", 2],
      ["wrong", 13],
      ["nearly", 14],
      ["right", 30],
    ] as Array<[Grade, number]>)
      s = review(s, id(0), g, T + d);
    return JSON.stringify(s);
  };
  assert.equal(run(), run());
});

// --- Bad input ---------------------------------------------------------------

test("bad example: the clock goes back, so nothing is negative", () => {
  const s = review(stateOf({ [id(0)]: item(10, T + 100) }), id(0), "right", T);
  const v = at(s, id(0));
  assert.ok(v.interval >= 1);
  assert.ok(v.last >= T + 100);
  assert.equal(v.due, v.last + v.interval);
  assert.equal(s.daily.day, T + 100);
});

test("bad example: malformed item IDs, grades and days are refused at every entry", () => {
  const bad = [
    "",
    "origin-1",
    "-/-",
    "ta2-2042/",
    "/origin-1",
    "ta2-2042/name-xx",
    "ta2-2042/name-la/x",
    "ta2-42/origin-1",
    "TA2-2042/origin-1",
    "added-/origin-1",
    "ta2-2042/origin-x",
    "ta2-2042/origin-1 ",
  ];
  for (const b of bad) {
    assert.throws(() => review(emptyState(), b, "right", T), RangeError, b);
    assert.throws(
      () => buildSession({ state: emptyState(), catalogue: [b], today: T }),
      RangeError,
      b,
    );
    assert.throws(() => correct(emptyState(), b, "right", T), RangeError, b);
  }
  for (const ok of [
    "ta2-2042/origin-1",
    "ta2-2042/name-la",
    "ta2-2042/name-ru",
    "ta2-2042/name-en",
    "added-puborectalis/nerve-12",
    "added-a-b/action-1",
  ])
    review(emptyState(), ok, "right", T);
  assert.throws(
    () => review(emptyState(), id(0), "good" as Grade, T),
    RangeError,
  );
  assert.throws(
    () => correct(emptyState(), id(0), "good" as Grade, T),
    RangeError,
  );
  for (const d of [Number.NaN, 1.5, -1, 2e6, Number.MAX_SAFE_INTEGER])
    assert.throws(() => review(emptyState(), id(0), "right", d), RangeError);
  assert.throws(
    () =>
      buildSession({ state: emptyState(), catalogue: [], today: Number.NaN }),
    RangeError,
  );
});

test("the largest accepted day and counters still give a state that parses back", () => {
  const top = 1_000_000;
  const s = review(emptyState(), id(0), "right", top);
  assert.deepEqual(roundTrip(s), s);
  const many = stateOf(
    { [id(0)]: item(1, T, { wrong: 1_000_000 }) },
    { corrections: 1_000_000 },
  );
  const after = review(many, id(0), "wrong", T);
  assert.deepEqual(roundTrip(after), after);
  assert.equal(at(after, id(0)).wrong, 1_000_000);
  assert.equal(after.daily.corrections, 1_000_000);
});

// --- Saved state ----------------------------------------------------------------

test("the state is plain JSON and parses back to the same state", () => {
  let s = emptyState();
  s = review(s, id(0), "right", T);
  s = review(s, id(1), "wrong", T);
  s = review(s, id(2), "unknown", T);
  assert.deepEqual(roundTrip(s), s);
  assert.equal(s.version, 1);
  assert.deepEqual(s.daily.missed, [id(1), id(2)]);
});

test("a retired item (not in any catalogue) is accepted and kept", () => {
  const s = stateOf({ "added-gone-muscle/origin-9": item(5, T) });
  assert.deepEqual(roundTrip(s), s);
});

const GONE = Symbol("delete this field");

/** A good saved state with one change at `path`: a new value, or GONE to remove the field. */
function damaged(
  path: string[],
  value: unknown,
  base?: ScheduleState,
): unknown {
  const root = JSON.parse(
    JSON.stringify(base ?? stateOf({ [id(0)]: item(5, T) })),
  ) as Record<string, unknown>;
  let at: Record<string, unknown> = root;
  for (const key of path.slice(0, -1)) at = at[key] as Record<string, unknown>;
  const last = path[path.length - 1] as string;
  if (value === GONE) delete at[last];
  else at[last] = value;
  return root;
}

/** Two items answered on day T: id(0) was missed, id(1) was right. */
const withMiss = () => {
  let s = emptyState();
  s = review(s, id(0), "wrong", T);
  s = review(s, id(1), "right", T);
  return s;
};

test("bad example: damaged, inconsistent or unknown-field state is refused", () => {
  const item0 = (field: string) => ["items", id(0), field];
  assert.doesNotThrow(() => parseState(damaged(["version"], 1)));
  assert.doesNotThrow(() => parseState(JSON.parse(JSON.stringify(withMiss()))));
  const bad: Array<[string, unknown]> = [
    ["null", null],
    ["array", []],
    ["version", damaged(["version"], 2)],
    ["no items", damaged(["items"], GONE)],
    ["no daily", damaged(["daily"], GONE)],
    ["extra top field", damaged(["extra"], 1)],
    ["extra item field", damaged(item0("extra"), 1)],
    ["extra daily field", damaged(["daily", "extra"], 1)],
    ["counters of an earlier format", damaged(["daily", "reviews"], 0)],
    ["missing item field", damaged(item0("difficulty"), GONE)],
    ["missing first", damaged(item0("first"), GONE)],
    ["bad id", damaged(["items", "bad"], {})],
    ["due one day too late, in range", damaged(item0("due"), T + 5 + 1)],
    ["due one day too early, in range", damaged(item0("due"), T + 5 - 1)],
    ["due far out of range", damaged(item0("due"), 9_999_999)],
    ["negative last", damaged(item0("last"), -1)],
    ["first after last", damaged(item0("first"), T + 1)],
    ["interval 0", damaged(item0("interval"), 0)],
    ["interval 181", damaged(item0("interval"), 181)],
    ["fractional day", damaged(item0("last"), 1.5)],
    ["string number", damaged(item0("due"), "x")],
    ["negative counter", damaged(item0("wrong"), -1)],
    ["null stability", damaged(item0("stability"), null)],
    ["zero stability", damaged(item0("stability"), 0)],
    [
      "stability below the model's minimum",
      damaged(item0("stability"), 0.0009),
    ],
    [
      "stability above the model's maximum",
      damaged(item0("stability"), 36_501),
    ],
    ["difficulty below 1", damaged(item0("difficulty"), 0.99)],
    ["difficulty 11", damaged(item0("difficulty"), 11)],
    ["recorded day before an item's last", damaged(["daily", "day"], T - 1)],
    ["recorded day after every item", damaged(["daily", "day"], T + 1)],
    [
      "missed id not an item",
      damaged(["daily", "missed"], [id(5)], withMiss()),
    ],
    ["missed twice", damaged(["daily", "missed"], [id(0), id(0)], withMiss())],
    ["missed not a list", damaged(["daily", "missed"], "x", withMiss())],
    [
      "missed but answered right (no failed counter)",
      damaged(["daily", "missed"], [id(1)], withMiss()),
    ],
    [
      "missed with a two-day interval",
      damaged(["items", id(0), "interval"], 2, withMiss()),
    ],
    ["negative corrections", damaged(["daily", "corrections"], -1)],
    [
      "day recorded with no items",
      { version: 1, items: {}, daily: { day: 5, corrections: 0, missed: [] } },
    ],
    [
      "corrections with no items",
      { version: 1, items: {}, daily: { day: 0, corrections: 3, missed: [] } },
    ],
  ];
  for (const [name, data] of bad)
    assert.throws(() => parseState(data), Error, name);
});

test("bad example: an import that claims correction attempts on a day without a mistake is refused", () => {
  const claim = (items: Record<string, ItemState>, corrections: number) =>
    JSON.parse(
      JSON.stringify(stateOf(items, { day: T + 9, corrections, missed: [] })),
    ) as unknown;
  const old = item(5, T + 9, { first: T, wrong: 1 });
  const yesterday = item(1, T + 8, { first: T, wrong: 1 });
  const today = item(1, T + 9, { first: T, wrong: 1 });
  // One attempt is refused as well as several. Each state has no mistake made today.
  const refused: Array<[string, Record<string, ItemState>]> = [
    ["right answers only", { [id(0)]: item(5, T + 9) }],
    ["an old wrong counter, answered right today", { [id(0)]: old }],
    [
      "an old unknown counter, answered right today",
      { [id(0)]: { ...old, unknown: 1, wrong: 0 } },
    ],
    [
      "yesterday's miss and an item right today",
      { [id(0)]: yesterday, [id(1)]: item(5, T + 9, { first: T }) },
    ],
    [
      "yesterday's miss and a new item right today",
      { [id(0)]: yesterday, [id(1)]: item(5, T + 9, { first: T + 9 }) },
    ],
  ];
  for (const [name, items] of refused)
    for (const corrections of [1, 3])
      assert.throws(
        () => parseState(claim(items, corrections)),
        Error,
        `${name}, ${corrections} attempts`,
      );
  for (const corrections of [1, 3])
    assert.doesNotThrow(
      () => parseState(claim({ [id(0)]: today }, corrections)),
      `an item missed today, ${corrections} attempts`,
    );
  // A new item missed today, corrected, then answered right again the same day: its first answer
  // was today, so the mistake was too, and the state parses back.
  let again = emptyState();
  again = review(again, id(0), "wrong", T);
  again = correct(again, id(0), "right", T);
  again = review(again, id(0), "right", T);
  assert.equal(at(again, id(0)).interval, 2);
  assert.equal(again.daily.corrections, 1);
  assert.deepEqual(roundTrip(again), again);
  // And a day that really had corrections, through the functions, parses back.
  let s = emptyState();
  s = review(s, id(0), "wrong", T);
  s = review(s, id(1), "right", T);
  s = correct(s, id(0), "right", T);
  assert.equal(s.daily.corrections, 1);
  assert.deepEqual(roundTrip(s), s);
});

test("bad example: a missed item must have a one-day interval and must have been reviewed on the recorded day", () => {
  // Each state is otherwise consistent: dates agree, the recorded day is the latest review.
  const listed = (items: Record<string, ItemState>, missed: string[]) =>
    JSON.parse(JSON.stringify(stateOf(items, { missed }))) as unknown;
  // A failed counter and a two-day interval whose due day agrees with it.
  assert.throws(
    () => parseState(listed({ [id(0)]: item(2, T, { wrong: 1 }) }, [id(0)])),
    /failed today/,
  );
  // Failed, a one-day interval, but last reviewed the day before the recorded day.
  assert.throws(
    () =>
      parseState(
        listed(
          {
            [id(0)]: item(1, T - 1, { wrong: 1 }),
            [id(1)]: item(5, T),
          },
          [id(0)],
        ),
      ),
    /not reviewed on the recorded day/,
  );
  // A one-day interval and the right day, but neither failed counter set (a first "nearly").
  assert.throws(
    () => parseState(listed({ [id(0)]: item(1, T) }, [id(0)])),
    /failed today/,
  );
  // The same two states without the fault are accepted.
  assert.doesNotThrow(() =>
    parseState(listed({ [id(0)]: item(1, T, { wrong: 1 }) }, [id(0)])),
  );
  assert.doesNotThrow(() =>
    parseState(
      listed({ [id(0)]: item(1, T, { wrong: 1 }), [id(1)]: item(5, T) }, [
        id(0),
      ]),
    ),
  );
});

test("bad example: values that are not plain, whole or in range are refused with their own message", () => {
  const withValue = (path: string[], value: unknown) => {
    const root = JSON.parse(
      JSON.stringify(stateOf({ [id(0)]: item(5, T) })),
    ) as Record<string, unknown>;
    let at = root;
    for (const key of path.slice(0, -1))
      at = at[key] as Record<string, unknown>;
    at[path[path.length - 1] as string] = value;
    return root;
  };
  const cases: Array<[string[], unknown, RegExp]> = [
    [["items"], null, /no items/],
    [["items"], [], /no items/],
    [["items"], "x", /no items/],
    [["daily"], null, /no daily record/],
    [["daily"], [], /no daily record/],
    [["items", id(0)], [], /Bad item in state/],
    [["items", id(0)], null, /Bad item in state/],
    // Whole numbers: a fraction, NaN or a string is refused, and so is a one-day interval of 0.
    [["items", id(0), "interval"], 2.5, /interval/],
    [["items", id(0), "interval"], Number.NaN, /interval/],
    [["items", id(0), "interval"], "5", /interval/],
    [["items", id(0), "interval"], 0, /interval/],
    [["items", id(0), "last"], 1.5, /last/],
    [["items", id(0), "due"], T + 5.5, /due/],
    [["items", id(0), "wrong"], 0.5, /wrong/],
    [["daily", "corrections"], 0.5, /corrections/],
    [["daily", "day"], T + 0.5, /daily.day/],
    // Numbers in a range: NaN, infinity and a string are refused.
    [["items", id(0), "stability"], Number.NaN, /stability/],
    [["items", id(0), "stability"], Number.POSITIVE_INFINITY, /stability/],
    [["items", id(0), "stability"], "3", /stability/],
    [["items", id(0), "difficulty"], Number.NaN, /difficulty/],
    [["items", id(0), "difficulty"], "5", /difficulty/],
  ];
  // An interval of 0 whose due day agrees with it (due = last): only the interval's own range refuses it.
  const zero = withValue(["items", id(0), "interval"], 0) as {
    items: Record<string, { due: number }>;
  };
  (zero.items[id(0)] as { due: number }).due = T;
  assert.throws(() => parseState(zero), /interval/);
  for (const [path, value, message] of cases)
    assert.throws(
      () => parseState(withValue(path, value)),
      message,
      `${path.join(".")} = ${String(value)}`,
    );
});

test("counters: a first answer starts both at 0, and only a miss raises its own", () => {
  const counters = (grades: Grade[]) => {
    let state = emptyState();
    let day = T;
    for (const g of grades) {
      state = review(state, id(0), g, day);
      day = at(state, id(0)).due;
    }
    const v = at(state, id(0));
    return [v.wrong, v.unknown];
  };
  assert.deepEqual(counters(["right"]), [0, 0]);
  assert.deepEqual(counters(["nearly"]), [0, 0]);
  assert.deepEqual(counters(["wrong"]), [1, 0]);
  assert.deepEqual(counters(["unknown"]), [0, 1]);
  assert.deepEqual(counters(["wrong", "right", "unknown", "nearly"]), [1, 1]);
});

test("day 0 is a day like any other, and a success the same day takes the item off the missed list", () => {
  let state = review(emptyState(), id(0), "right", 0);
  assert.equal(state.daily.day, 0);
  assert.equal(at(state, id(0)).last, 0);
  assert.equal(at(state, id(0)).first, 0);
  // Missed, then answered right again on the same day: no longer missed, and the state parses.
  state = review(emptyState(), id(0), "wrong", T);
  state = review(state, id(1), "wrong", T);
  state = review(state, id(0), "right", T);
  assert.deepEqual(state.daily.missed, [id(1)]);
  assert.deepEqual(correctionItems(state, T, ALL), [id(1)]);
  assert.deepEqual(roundTrip(state), state);
});

test("a queue of two or three items starts at each of its places on some day", () => {
  for (const size of [2, 3]) {
    const order = Array.from({ length: size }, (_, i) => id(5 - i));
    const starts = new Set<string | undefined>();
    for (let day = T; day < T + 40; day++) {
      let state = emptyState();
      for (const x of order) state = review(state, x, "wrong", day);
      const shown = correctionItems(state, day, ALL);
      assertRotationOf(order, shown, `${size} items, day ${day}`);
      starts.add(shown[0]);
    }
    assert.equal(starts.size, size, `${size} items: every start is used`);
  }
});

test("bad example: one claimed correction attempt on states made by review() is refused", () => {
  const claimOne = (state: ScheduleState) =>
    JSON.parse(
      JSON.stringify({ ...state, daily: { ...state.daily, corrections: 1 } }),
    ) as unknown;
  // A first "nearly" has a one-day interval and no failure. Wrong then right, and unknown then
  // nearly, on the next day: the mistake is from yesterday and today's answer was a success.
  const made: Array<[string, ScheduleState]> = [
    ["a first nearly", review(emptyState(), id(0), "nearly", T)],
    [
      "wrong, then right the next day",
      review(review(emptyState(), id(0), "wrong", T), id(0), "right", T + 1),
    ],
    [
      "unknown, then nearly the next day",
      review(review(emptyState(), id(0), "unknown", T), id(0), "nearly", T + 1),
    ],
  ];
  assert.equal(at(made[0]?.[1] as ScheduleState, id(0)).interval, 1);
  assert.equal(at(made[1]?.[1] as ScheduleState, id(0)).interval, 2);
  for (const [name, state] of made) {
    assert.doesNotThrow(() => roundTrip(state), `${name} without a claim`);
    assert.throws(() => parseState(claimOne(state)), Error, name);
  }
});

/**
 * The queue of one day worked out here, not by the code: the missed items in the order of the
 * first miss, started at the item that `correctionItems` shows first (any start is allowed,
 * assertRotationOf checks it), then a right or nearly right answer takes an item off and a miss
 * puts it at the back.
 */
function expectedQueue(order: string[], first: string) {
  const start = order.indexOf(first);
  assert.ok(start >= 0);
  return [...order.slice(start), ...order.slice(0, start)];
}

test("the queue after each correction attempt: wrong or unknown first, 1, 3 and 20 misses, several days, saved and loaded", () => {
  const orders: Record<number, string[]> = {
    1: [id(4)],
    3: [id(4), id(1), id(3)],
    20: Array.from({ length: 20 }, (_, i) => id((i * 7 + 3) % 20)),
  };
  const grades: Grade[] = ["wrong", "nearly", "unknown", "right"];
  for (const size of [1, 3, 20]) {
    const order = orders[size] as string[];
    assert.equal(new Set(order).size, size);
    for (const day of [0, 1, 2, T, T + 1]) {
      for (const firstGrade of ["wrong", "unknown"] as Grade[]) {
        let state = emptyState();
        for (const x of order) state = review(state, x, "wrong", day);
        assert.deepEqual(state.daily.missed, order);
        const shown = correctionItems(state, day, ALL);
        assertRotationOf(order, shown, `${size} items, day ${day}`);
        let queue = expectedQueue(order, shown[0] as string);
        for (let attempt = 0; attempt < 12; attempt++) {
          if (queue.length === 0) {
            assert.deepEqual(correctionItems(state, day, ALL), []);
            break;
          }
          const x = correctionItems(state, day, ALL)[0] as string;
          const grade =
            attempt === 0 ? firstGrade : (grades[attempt % 4] as Grade);
          assert.equal(
            x,
            queue[0],
            `${size} items, day ${day}, attempt ${attempt}`,
          );
          state = roundTrip(correct(state, x, grade, day));
          queue =
            grade === "right" || grade === "nearly"
              ? queue.slice(1)
              : [...queue.slice(1), x];
          const label = `${size} items, day ${day}, ${firstGrade} first, attempt ${attempt + 1}`;
          assert.deepEqual(state.daily.missed, queue, `stored: ${label}`);
          assert.deepEqual(
            correctionItems(state, day, ALL),
            queue.slice(0, 12 - (attempt + 1)),
            `shown: ${label}`,
          );
        }
      }
    }
  }
});

test("a correction keeps the active items that sit behind retired ones", () => {
  const retired = Array.from(
    { length: 12 },
    (_, i) => `added-gone-a/origin-${i + 1}`,
  );
  const active = [id(0), id(1)];
  for (const day of [0, 1, 2, 3, T]) {
    let state = emptyState();
    for (const x of [id(0), ...retired, id(1)])
      state = review(state, x, "wrong", day);
    const shown = correctionItems(state, day, active);
    assert.deepEqual([...shown].sort(), [...active].sort(), `day ${day}`);
    state = roundTrip(correct(state, shown[0] as string, "right", day));
    assert.deepEqual(
      correctionItems(state, day, active),
      [shown[1]],
      `day ${day}: the second item is still offered`,
    );
    assert.equal(state.daily.missed.length, 13, "the other records are kept");
    for (const x of retired) assert.ok(state.daily.missed.includes(x));
  }
});

test("the session and correctionItems show the same list under every correction limit", () => {
  const order = Array.from({ length: 20 }, (_, i) => id((i * 7 + 3) % 20));
  for (const day of [0, 1, T]) {
    let state = emptyState();
    for (const x of order) state = review(state, x, "wrong", day);
    // The start of the day's rotation, read with a limit large enough to show it.
    const queue = expectedQueue(
      order,
      correctionItems(state, day, ALL)[0] as string,
    );
    for (const correctionCap of [0, 1, 3, 12]) {
      const limits = { ...STANDARD_LIMITS, correctionCap };
      const both = (st: ScheduleState, left: number, what: string) => {
        const want =
          st.daily.corrections === 0 ? queue : (st.daily.missed as string[]);
        assert.deepEqual(
          correctionItems(st, day, ALL, limits),
          want.slice(0, left),
          `items, cap ${correctionCap}, ${what}`,
        );
        assert.deepEqual(
          buildSession({ state: st, catalogue: ALL, today: day, limits })
            .correction,
          want.slice(0, left),
          `session, cap ${correctionCap}, ${what}`,
        );
      };
      both(state, correctionCap, "before");
      const after = roundTrip(correct(state, queue[0] as string, "wrong", day));
      both(after, Math.max(0, correctionCap - 1), "after one wrong attempt");
    }
  }
});

const item0Path = (field: string) => ["items", id(0), field];

test("a stability at the model's minimum and maximum is accepted and can be reviewed", () => {
  for (const stability of [0.001, 36_500]) {
    const state = parseState(
      damaged(item0Path("stability"), stability) as unknown,
    );
    for (const g of ["right", "nearly", "wrong", "unknown"] as Grade[])
      assert.deepEqual(
        roundTrip(review(state, id(0), g, T + 5)).items[id(0)]?.last,
        T + 5,
      );
  }
});

test("property: every accepted state can be reviewed with every grade on every later day, and parsed again", () => {
  const random = rng(77);
  const edge = (a: number, b: number) =>
    random() < 0.3 ? (random() < 0.5 ? a : b) : a + random() * (b - a);
  for (let round = 0; round < 300; round++) {
    const n = 1 + Math.floor(random() * 5);
    const items: Record<string, ItemState> = {};
    let top = 0;
    for (let i = 0; i < n; i++) {
      const interval = 1 + Math.floor(edge(0, 179));
      const last = Math.floor(edge(0, random() < 0.1 ? 1_000_000 : 30_000));
      const first = Math.floor(random() * (last + 1));
      items[id(i)] = {
        stability: edge(0.001, 36_500),
        difficulty: edge(1, 10),
        interval,
        due: last + interval,
        first,
        last,
        wrong: Math.floor(random() * 3),
        unknown: Math.floor(random() * 3),
      };
      top = Math.max(top, last);
    }
    const parsed = parseState(
      JSON.parse(JSON.stringify(stateOf(items, { day: top }))),
    );
    for (const x of Object.keys(items)) {
      for (const g of ["right", "nearly", "wrong", "unknown"] as Grade[]) {
        for (const later of [0, 1, 7, 400, 1_000_000 - top]) {
          const day = Math.min(1_000_000, top + later);
          const next = review(parsed, x, g, day);
          assert.deepEqual(roundTrip(next), next, `${x} ${g} +${later}`);
          buildSession({
            state: next,
            catalogue: Object.keys(items),
            today: day,
          });
          buildSession({
            state: parsed,
            catalogue: Object.keys(items),
            today: day,
          });
        }
      }
    }
  }
});

// --- Daily limits hold for the day, not for one call -----------------------------

test("reopening the app three times in a day never passes the day's limits", () => {
  const cat = catalogue(200);
  let state = pile(100, 5, 3, T);
  const offered: number[] = [];
  const newOffered: number[] = [];
  for (let open = 0; open < 3; open++) {
    const r = answerSession(state, cat, T, () => "right");
    offered.push(r.session.due.length);
    newOffered.push(r.session.newItems.length);
    state = roundTrip(r.state);
  }
  assert.deepEqual(offered, [48, 0, 0]);
  assert.deepEqual(newOffered, [0, 0, 0]);
  assert.equal(doneToday(state).reviews, 48);
});

test("the day's review cap is 48 in total when the pile is large", () => {
  const cat = catalogue(200);
  let state = pile(100, 5, 3, T);
  const first = buildSession({ state, catalogue: cat, today: T });
  for (const x of first.due) state = review(state, x, "right", T);
  assert.equal(first.due.length, 48);
  const again = buildSession({
    state: roundTrip(state),
    catalogue: cat,
    today: T,
  });
  assert.equal(again.due.length, 0, "a day's reviews are all used");
  assert.equal(again.backlog, 52);
  const tomorrow = buildSession({ state, catalogue: cat, today: T + 1 });
  assert.equal(tomorrow.due.length, 48);
});

test("a half-finished session offers what is left, and no more", () => {
  const cat = catalogue(200);
  let state = pile(100, 5, 3, T);
  const s1 = buildSession({ state, catalogue: cat, today: T });
  for (const x of s1.due.slice(0, 20)) state = review(state, x, "right", T);
  const s2 = buildSession({
    state: roundTrip(state),
    catalogue: cat,
    today: T,
  });
  assert.equal(s2.due.length, 28);
  assert.equal(
    new Set([...s1.due.slice(0, 20), ...s2.due]).size,
    48,
    "no item twice",
  );
});

test("new items: 18 a day in total, also across reopenings and half-done sessions", () => {
  const cat = catalogue(100);
  let state = emptyState();
  const s1 = buildSession({ state, catalogue: cat, today: T });
  assert.deepEqual(s1.newItems, cat.slice(0, 18));
  for (const x of s1.newItems.slice(0, 10))
    state = review(state, x, "right", T);
  const s2 = buildSession({
    state: roundTrip(state),
    catalogue: cat,
    today: T,
  });
  assert.deepEqual(s2.newItems, cat.slice(10, 18));
  for (const x of s2.newItems) state = review(state, x, "right", T);
  const s3 = buildSession({
    state: roundTrip(state),
    catalogue: cat,
    today: T,
  });
  assert.deepEqual(s3.newItems, []);
  assert.equal(s3.newPaused, false);
  const next = buildSession({ state, catalogue: cat, today: T + 1 });
  assert.deepEqual(next.newItems, cat.slice(18, 36));
});

test("whether new items are paused does not flip during the day", () => {
  const cat = catalogue(300);
  let state = pile(30, 5, 3, T);
  const s1 = buildSession({ state, catalogue: cat, today: T });
  assert.equal(s1.newPaused, true);
  for (const x of s1.due) state = review(state, x, "right", T);
  const s2 = buildSession({
    state: roundTrip(state),
    catalogue: cat,
    today: T,
  });
  assert.equal(s2.due.length, 0);
  assert.equal(s2.newPaused, true, "30 were due today, so new items wait");
  let small = pile(20, 5, 3, T);
  const t1 = buildSession({ state: small, catalogue: cat, today: T });
  assert.equal(t1.newPaused, false);
  for (const x of t1.due) small = review(small, x, "right", T);
  assert.equal(
    buildSession({ state: small, catalogue: cat, today: T }).newPaused,
    false,
  );
});

test("error correction: 12 attempts a day, from a rotating start in the order of the first miss, across reopenings", () => {
  const cat = catalogue(60);
  let state = pile(20, 5, 3, T);
  const s = buildSession({ state, catalogue: cat, today: T });
  const misses = s.due.slice(0, 20);
  for (const x of misses) state = review(state, x, "wrong", T);
  // The list starts at a different miss each day and runs on in the order of the first miss.
  const queue = correctionItems(state, T, ALL);
  const start = misses.indexOf(queue[0] ?? "");
  assert.ok(start >= 0);
  const rotated = [...misses.slice(start), ...misses.slice(0, start)];
  assert.deepEqual(queue, rotated.slice(0, 12));
  for (const x of queue.slice(0, 6)) state = correct(state, x, "right", T);
  state = roundTrip(state);
  assert.deepEqual(correctionItems(state, T, ALL), queue.slice(6, 12));
  for (const x of queue.slice(6, 12)) state = correct(state, x, "wrong", T);
  assert.deepEqual(correctionItems(state, T, ALL), [], "12 attempts are used");
  assert.deepEqual(
    correctionItems(state, T + 1, ALL),
    [],
    "the next day starts with none",
  );
  for (const x of misses)
    assert.equal(at(state, x).due, T + 1, "every miss is back tomorrow");
});

test("when every answer is wrong for 180 days, the correction attempts rotate over all the missed items", () => {
  // The review's example: 36 items are missed every day and 12 attempts fit. They used to go
  // to the same 12 items every day, and the other 24 were never corrected.
  const cat = catalogue(1440);
  let state = emptyState();
  const attempts = new Map<string, number>();
  for (let day = 0; day < 180; day++) {
    const s = buildSession({ state, catalogue: cat, today: T + day });
    for (const x of [...s.due, ...s.newItems])
      state = review(state, x, "wrong", s.day);
    for (const x of correctionItems(state, s.day, cat)) {
      attempts.set(x, (attempts.get(x) ?? 0) + 1);
      state = correct(state, x, "wrong", s.day);
    }
    state = roundTrip(state);
  }
  const met = Object.keys(state.items);
  assert.equal(met.length, 36);
  const counts = met.map((x) => attempts.get(x) ?? 0);
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    180 * 12,
    "every day uses its 12 attempts",
  );
  assert.ok(
    Math.min(...counts) >= 45,
    `fewest attempts: ${Math.min(...counts)}`,
  );
  assert.ok(Math.max(...counts) <= 75, `most attempts: ${Math.max(...counts)}`);
});

test("rotation reaches every item for queues above the cap, 48 and sizes 12 does not divide", () => {
  for (const n of [13, 20, 30, 36, 48]) {
    const cat = catalogue(n);
    let state = pile(n, 1, 0, T);
    const attempts = new Map<string, number>();
    for (let day = 0; day < 180; day++) {
      const r = answerSession(state, cat, T + day, () => "wrong", "wrong");
      for (const x of r.corrections)
        attempts.set(x, (attempts.get(x) ?? 0) + 1);
      state = r.state;
    }
    const counts = cat.map((x) => attempts.get(x) ?? 0);
    const fair = (180 * 12) / n;
    assert.equal(
      counts.reduce((a, b) => a + b, 0),
      180 * 12,
      `${n} items: every day uses its 12 attempts`,
    );
    assert.ok(
      Math.min(...counts) >= 0.7 * fair && Math.max(...counts) <= 1.3 * fair,
      `${n} items: ${Math.min(...counts)} to ${Math.max(...counts)} attempts, fair is ${fair}`,
    );
  }
});

test("the rotation of corrections changes no date and keeps the order within a day", () => {
  const cat = catalogue(60);
  let state = emptyState();
  for (let i = 0; i < 20; i++) state = review(state, id(i), "wrong", T);
  const snapshot = JSON.stringify(state);
  const first = correctionItems(state, T, cat);
  assert.equal(first.length, 12);
  // The list does not move while the learner works through it.
  let next = state;
  for (const x of first.slice(0, 5)) {
    assert.deepEqual(
      correctionItems(next, T, cat).slice(0, 1),
      [x],
      "the next item is the one that was listed",
    );
    next = correct(next, x, "right", T);
  }
  assert.deepEqual(correctionItems(next, T, cat), first.slice(5, 12));
  // Right and wrong attempts change no item at all: not an interval, a due day or a counter.
  assert.deepEqual(next.items, state.items);
  for (const x of first.slice(5, 8)) next = correct(next, x, "wrong", T);
  assert.deepEqual(next.items, state.items);
  // The input state was not changed either.
  assert.equal(JSON.stringify(state), snapshot);
});

test("the thirteenth miss is also due tomorrow, not months away", () => {
  let state = stateOf(
    Object.fromEntries(
      Array.from({ length: 13 }, (_, i) => [id(i), item(180, T)]),
    ),
  );
  for (let i = 0; i < 13; i++) state = review(state, id(i), "wrong", T + 180);
  assert.equal(at(state, id(12)).due, T + 181);
});

test("a correction answered wrong goes to the back, and right takes the item off", () => {
  let state = emptyState();
  for (const x of [id(0), id(1), id(2)]) state = review(state, x, "unknown", T);
  const [a, b, c] = correctionItems(state, T, ALL);
  assert.ok(a && b && c);
  assertRotationOf([id(0), id(1), id(2)], [a, b, c], "the day's list");
  state = correct(state, a, "wrong", T);
  assert.deepEqual(correctionItems(state, T, ALL), [b, c, a]);
  state = correct(state, b, "nearly", T);
  assert.deepEqual(correctionItems(state, T, ALL), [c, a]);
  const same = correct(state, id(5), "right", T);
  assert.deepEqual(
    same,
    state,
    "an item that was not missed today is left alone",
  );
});

test("an item that was right and later wrong is corrected in the order of its first miss", () => {
  // Written in an order that is not alphabetical, on several days, so a start place picked
  // by the day gives every rotation.
  const order = [id(2), id(5), id(0), id(4), id(1)];
  assert.notDeepEqual(order, [...order].sort());
  const seenStarts = new Set<string | undefined>();
  for (let day = T; day < T + 14; day++) {
    let state = emptyState();
    // id(0) is answered right first and missed third: the first answer is not the first miss.
    state = review(state, id(0), "right", day);
    for (const x of order) state = review(state, x, "wrong", day);
    assert.deepEqual(state.daily.missed, order);
    const shown = correctionItems(state, day, ALL);
    assert.equal(shown.length, 5);
    assertRotationOf(order, shown, `day ${day}`);
    seenStarts.add(shown[0]);
  }
  assert.ok(seenStarts.size > 1, "the start place changes from day to day");
});

test("a second miss of the same item keeps its place and does not list it twice", () => {
  // Three misses in a non-alphabetical order, then the first one is missed again.
  const order = [id(4), id(1), id(3)];
  assert.notDeepEqual(order, [...order].sort());
  for (let day = T; day < T + 9; day++) {
    let again = emptyState();
    for (const x of order) again = review(again, x, "wrong", day);
    again = review(again, id(4), "unknown", day);
    assert.deepEqual(again.daily.missed, order);
    assertRotationOf(order, correctionItems(again, day, ALL), `day ${day}`);
    assert.equal(correctionItems(again, day, ALL).length, 3);
  }
  let state = emptyState();
  state = review(state, id(0), "wrong", T);
  state = review(state, id(1), "wrong", T);
  state = review(state, id(0), "unknown", T);
  assert.deepEqual(state.daily.missed, [id(0), id(1)]);
  assert.equal(at(state, id(0)).wrong, 1);
  assert.equal(at(state, id(0)).unknown, 1);
});

test("the day's record follows the items, and the clock going back keeps it", () => {
  let state = emptyState();
  state = review(state, id(0), "right", T);
  assert.deepEqual(state.daily, { day: T, corrections: 0, missed: [] });
  assert.deepEqual(doneToday(state), { reviews: 0, introduced: 1 });
  state = review(state, id(0), "right", T + 2);
  assert.equal(state.daily.day, T + 2);
  assert.deepEqual(doneToday(state), { reviews: 1, introduced: 0 });
  const back = review(state, id(1), "right", T);
  assert.equal(back.daily.day, T + 2);
  assert.deepEqual(doneToday(back), { reviews: 1, introduced: 1 });
  // A second review of the same item on the same day is not a second place used.
  const twice = review(back, id(0), "right", T + 2);
  assert.deepEqual(doneToday(twice), { reviews: 1, introduced: 1 });
});

test("retired items are never offered for correction and never take a place there", () => {
  let state = emptyState();
  const retired = Array.from(
    { length: 12 },
    (_, i) => `added-gone-a/origin-${i + 1}`,
  );
  for (const x of retired) state = review(state, x, "wrong", T);
  state = review(state, id(0), "wrong", T);
  state = roundTrip(state);
  assert.deepEqual(correctionItems(state, T, [id(0)]), [id(0)]);
  assert.deepEqual(correctionItems(state, T, []), []);
  assert.deepEqual(
    buildSession({ state, catalogue: [id(0)], today: T }).correction,
    [id(0)],
  );
  assert.deepEqual(
    buildSession({ state, catalogue: [], today: T }).correction,
    [],
  );
  assert.equal(Object.keys(state.items).length, 13, "retired items are kept");
});

test("retired items never take a place in the 12, whatever the day's start place", () => {
  // 12 retired items and one that is listed, on days when the start place falls on every side.
  const retired = Array.from(
    { length: 12 },
    (_, i) => `added-gone-a/origin-${i + 1}`,
  );
  for (const day of [0, 1, 2, 3, 5, 8, T, T + 1, T + 2]) {
    let state = emptyState();
    for (const x of retired) state = review(state, x, "wrong", day);
    state = review(state, id(0), "wrong", day);
    assert.deepEqual(
      correctionItems(state, day, [id(0)]),
      [id(0)],
      `day ${day}`,
    );
    state = correct(state, id(0), "right", day);
    assert.deepEqual(correctionItems(state, day, [id(0)]), [], `day ${day}`);
  }
});

test("property: finishing a session in any number of pieces gives the same items as finishing it in one go", () => {
  const random = rng(33);
  const grades: Grade[] = ["right", "nearly", "wrong", "unknown"];
  for (let round = 0; round < 60; round++) {
    const seen = 20 + Math.floor(random() * 160);
    const cat = catalogue(seen + 60);
    const today = T + 300;
    const items: Record<string, ItemState> = {};
    for (let i = 0; i < seen; i++) {
      const interval = [1, 3, 10, 40][Math.floor(random() * 4)] ?? 1;
      items[id(i)] = item(
        interval,
        today - interval - Math.floor(random() * 20),
        {
          stability: Math.max(0.05, interval * (0.2 + random() * 2)),
        },
      );
    }
    const start = stateOf(items);
    const first = buildSession({ state: start, catalogue: cat, today });
    const planned = new Set([...first.due, ...first.newItems]);
    const answered = new Set<string>();
    let state = start;
    for (let guard = 0; guard < 400; guard++) {
      const s = buildSession({
        state: roundTrip(state),
        catalogue: cat,
        today,
      });
      const offered = [...s.due, ...s.newItems].filter((x) => !answered.has(x));
      assert.equal(
        offered.length,
        [...s.due, ...s.newItems].length,
        "an answered item came back",
      );
      if (offered.length === 0) break;
      const pick = offered[Math.floor(random() * offered.length)] as string;
      answered.add(pick);
      state = review(
        state,
        pick,
        grades[Math.floor(random() * 4)] ?? "right",
        today,
      );
    }
    assert.deepEqual(
      [...answered].sort(),
      [...planned].sort(),
      `round ${round}`,
    );
  }
});

test("a plan belongs to its day: late answers are recorded on that day, and the next day is built afresh", () => {
  const cat = catalogue(400);
  let state = emptyState();
  for (let d = 0; d < 2; d++) {
    const s = buildSession({ state, catalogue: cat, today: T + d });
    assert.equal(s.day, T + d);
    for (const x of s.newItems) state = review(state, x, "right", s.day);
  }
  // Day T+2: 18 reviews due, 18 new items offered. The learner keeps this plan open past 04:00.
  const plan = buildSession({ state, catalogue: cat, today: T + 2 });
  assert.equal(plan.day, T + 2);
  assert.equal(plan.due.length, 18);
  assert.equal(plan.newItems.length, 18);
  // The app records the answers with the day of the plan, not with the clock.
  for (const x of [...plan.due, ...plan.newItems])
    state = review(state, x, "wrong", plan.day);
  assert.equal(state.daily.day, T + 2, "the answers belong to the plan's day");
  assert.deepEqual(doneToday(state), { reviews: 18, introduced: 18 });
  assert.ok(correctionItems(state, plan.day, cat).length <= 12);
  // The next day starts from a fresh build: 54 are due, so new items are paused.
  const next = buildSession({ state, catalogue: cat, today: T + 3 });
  assert.equal(next.day, T + 3);
  assert.equal(next.due.length, 48);
  assert.equal(next.backlog, 6);
  assert.equal(next.newPaused, true);
  assert.deepEqual(next.newItems, []);
});

test("a session built when the clock is behind the recorded day carries the recorded day", () => {
  const state = review(emptyState(), id(0), "right", T + 5);
  assert.equal(
    buildSession({ state, catalogue: catalogue(3), today: T }).day,
    T + 5,
  );
});

test("the lost-item check sees an item that was introduced and then is missing", () => {
  const state = review(emptyState(), id(0), "right", T);
  assert.deepEqual(lostItems(new Set([id(0)]), state), []);
  assert.deepEqual(lostItems(new Set([id(0), id(1)]), state), [id(1)]);
  assert.deepEqual(lostItems(new Set([id(0)]), emptyState()), [id(0)]);
});

// --- The session ----------------------------------------------------------------

test("with nothing seen, a session offers 18 new items in catalogue order and no reviews", () => {
  const s = buildSession({
    state: emptyState(),
    catalogue: catalogue(100),
    today: T,
  });
  assert.deepEqual(s.due, []);
  assert.equal(s.backlog, 0);
  assert.equal(s.newPaused, false);
  assert.deepEqual(s.newItems, catalogue(18));
  assert.deepEqual(s.correction, []);
});

test("items not yet due are not asked, and items due today are", () => {
  let state = review(emptyState(), id(0), "right", T);
  state = review(state, id(1), "wrong", T);
  const day1 = buildSession({ state, catalogue: catalogue(10), today: T + 1 });
  assert.deepEqual(day1.due, [id(1)]);
  assert.ok(!day1.newItems.includes(id(0)));
});

test("a missed week does not create a wall of reviews", () => {
  const today = T + 7;
  const state = pile(300, 7, 7, today);
  const s = buildSession({ state, catalogue: catalogue(300), today });
  assert.equal(s.due.length, 48);
  assert.equal(s.backlog, 252);
  assert.equal(s.newPaused, true);
  assert.deepEqual(s.newItems, []);
});

test("a missed month: at most 48 a day, every item comes back, and new items wait for the pile", () => {
  const total = 600;
  let state = pile(total, 14, 30, T + 30);
  const cat = catalogue(total + 50);
  let today = T + 30;
  const asked = new Set<string>();
  let firstNewDay = -1;
  for (let day = 0; day < 60; day++, today++) {
    const s = buildSession({ state, catalogue: cat, today });
    assert.ok(s.due.length <= 48, `day ${day}: ${s.due.length}`);
    if (s.newItems.length > 0 && firstNewDay < 0) firstNewDay = day;
    for (const x of s.due) {
      asked.add(x);
      state = review(state, x, "right", today);
    }
    const left = Object.values(state.items).filter(
      (v) => v.due <= today,
    ).length;
    assert.equal(
      left,
      s.backlog,
      "what was not asked is exactly what is still due",
    );
    if (firstNewDay >= 0) break;
  }
  assert.equal(asked.size, total, "every item came back");
  assert.ok(firstNewDay >= 12, `new items came back after ${firstNewDay} days`);
});

test("new items are paused above 24 due items and not at 24 (and not at 299 either)", () => {
  const today = T + 10;
  const cat = catalogue(400);
  const run = (n: number) =>
    buildSession({ state: pile(n, 5, 1, today), catalogue: cat, today });
  assert.equal(run(24).newPaused, false);
  assert.equal(run(24).newItems.length, 18);
  assert.equal(run(25).newPaused, true);
  assert.equal(run(25).newItems.length, 0);
  assert.equal(run(299).newPaused, true);
  assert.equal(run(299).newItems.length, 0);
});

test("the order: the longest waiting first, with the items most likely forgotten moved up by at most 14 days", () => {
  const today = T + 100;
  const items: Record<string, ItemState> = {
    // due 30 days ago, but a long interval: still well remembered
    "ta2-2000/origin-1": item(100, today - 130),
    // due 8 days ago, tiny stability: most likely forgotten, so it goes before older items
    "ta2-2000/origin-2": item(1, today - 9, { stability: 0.05 }),
    "ta2-2000/origin-3": item(5, today - 15, { stability: 50 }),
    "ta2-2000/origin-4": item(5, today - 11, { stability: 50 }),
    "ta2-2000/origin-5": item(5, today - 5, { stability: 50 }),
  };
  const s = buildSession({
    state: stateOf(items),
    catalogue: Object.keys(items),
    today,
    limits: { ...STANDARD_LIMITS, reviewCap: 3, newPauseAbove: 3 },
  });
  assert.deepEqual(s.due, [
    "ta2-2000/origin-1",
    "ta2-2000/origin-2",
    "ta2-2000/origin-3",
  ]);
  assert.equal(s.backlog, 2);
  assert.equal(s.day, today);
});

test("ties are broken by due day, then by ID, so the order is always the same", () => {
  const today = T + 10;
  const items: Record<string, ItemState> = {
    "ta2-2001/origin-1": item(5, today - 10),
    "ta2-2000/origin-2": item(5, today - 10),
    "ta2-2000/origin-1": item(5, today - 10),
  };
  const s = buildSession({
    state: stateOf(items),
    catalogue: Object.keys(items).reverse(),
    today,
  });
  assert.deepEqual(s.due, [
    "ta2-2000/origin-1",
    "ta2-2000/origin-2",
    "ta2-2001/origin-1",
  ]);
});

test("items missing from the catalogue are kept in the state and not asked", () => {
  const state = pile(3, 5, 1, T + 10);
  const s = buildSession({ state, catalogue: [id(0)], today: T + 10 });
  assert.deepEqual(s.due, [id(0)]);
  assert.equal(Object.keys(state.items).length, 3);
});

test("the forecast counts the next days, with overdue items on the first day", () => {
  const today = T + 10;
  const items: Record<string, ItemState> = {
    "ta2-2000/origin-1": item(5, today - 8),
    "ta2-2000/origin-2": item(5, today - 5),
    "ta2-2000/origin-3": item(5, today - 4),
    "ta2-2000/origin-4": item(5, today - 2),
    "ta2-2000/origin-5": item(95, today - 5),
  };
  const s = buildSession({
    state: stateOf(items),
    catalogue: Object.keys(items),
    today,
  });
  assert.deepEqual(s.forecast, [
    { day: today, count: 2 },
    { day: today + 1, count: 1 },
    { day: today + 2, count: 0 },
    { day: today + 3, count: 1 },
    { day: today + 4, count: 0 },
    { day: today + 5, count: 0 },
    { day: today + 6, count: 0 },
  ]);
});

test("a repeated catalogue ID is offered once", () => {
  const s = buildSession({
    state: emptyState(),
    catalogue: [id(0), id(0), id(1)],
    today: T,
  });
  assert.deepEqual(s.newItems, [id(0), id(1)]);
});

// --- No starvation ---------------------------------------------------------------

test("a mature item among many short ones is served within the stated bound, even when every answer is a miss", () => {
  // The counter-example from the review: 144 one-day items and one 180-day item, all 7 days late.
  const today = T + 400;
  const items: Record<string, ItemState> = {};
  for (let i = 0; i < 144; i++) items[id(i)] = item(1, today - 8);
  const mature = "ta2-9999/origin-1";
  items[mature] = item(180, today - 187);
  const cat = [...Object.keys(items)];
  let state = stateOf(items);
  let servedOn = -1;
  for (let day = 0; day < 60 && servedOn < 0; day++) {
    const r = answerSession(state, cat, today + day, () => "unknown", "wrong");
    if (r.session.due.includes(mature)) servedOn = today + day;
    state = roundTrip(r.state);
  }
  const due = today - 7;
  const bound = Math.max(today, due + 14) + Math.ceil(144 / 48);
  assert.ok(
    servedOn > 0 && servedOn <= bound,
    `served on ${servedOn}, bound ${bound}`,
  );
  assert.ok(servedOn - today <= 10, "in this example it is within 10 days");
});

test("property: with the catalogue fixed and every day's reviews finished, no due item waits more than 14 days plus the others ahead of it, for any answers and any limits", () => {
  const random = rng(21);
  const limitSets = [
    STANDARD_LIMITS,
    { reviewCap: 1, newCap: 18, correctionCap: 12, newPauseAbove: 0 },
    { reviewCap: 6, newCap: 18, correctionCap: 12, newPauseAbove: 3 },
    { reviewCap: 90, newCap: 18, correctionCap: 12, newPauseAbove: 45 },
  ];
  for (const limits of limitSets) {
    for (const answers of ["miss", "mixed", "right"] as const) {
      for (let round = 0; round < 6; round++) {
        const n = 20 + Math.floor(random() * 80);
        const today = T + 500;
        const items: Record<string, ItemState> = {};
        for (let i = 0; i < n; i++) {
          const interval = [1, 3, 10, 40, 180][Math.floor(random() * 5)] ?? 1;
          const late = Math.floor(random() * 30);
          items[id(i)] = item(interval, today - interval - late, {
            stability: Math.max(0.3, interval * (0.5 + random())),
          });
        }
        const cat = catalogue(n);
        const dueOf = new Map(cat.map((x) => [x, at(stateOf(items), x).due]));
        const servedOn = new Map<string, number>();
        let state = stateOf(items);
        const days = 14 + Math.ceil(n / limits.reviewCap) + 12;
        for (let day = 0; day < days; day++) {
          const grade = (): Grade =>
            answers === "miss"
              ? "wrong"
              : answers === "right"
                ? "right"
                : random() < 0.5
                  ? "unknown"
                  : "right";
          const t = today + day;
          const s = buildSession({ state, catalogue: cat, today: t, limits });
          for (const x of s.due) {
            if (!servedOn.has(x)) servedOn.set(x, t);
            state = review(state, x, grade(), t);
          }
        }
        for (const x of cat) {
          const bound =
            Math.max(today, (dueOf.get(x) ?? 0) + 14) +
            Math.ceil((n - 1) / limits.reviewCap);
          const got = servedOn.get(x);
          assert.ok(
            got !== undefined && got <= bound,
            `${answers} ${JSON.stringify(limits)}: ${x} served ${got}, bound ${bound}`,
          );
        }
      }
    }
  }
});

test("property: with corrections done every day, an item due on day d is offered by max(today, d + 14) + ceil((n - 1) / 48), whatever the answers", () => {
  // The documented bound, with the day's corrections answered too. It replaces a test of
  // "places in the queue divided by 12", which was never the documented bound.
  const random = rng(21);
  for (const answers of ["miss", "mixed", "right"] as const) {
    for (let round = 0; round < 12; round++) {
      const n = 60 + Math.floor(random() * 240);
      const today = T + 500;
      const items: Record<string, ItemState> = {};
      for (let i = 0; i < n; i++) {
        const interval = [1, 3, 10, 40, 180][Math.floor(random() * 5)] ?? 1;
        const late = Math.floor(random() * 30);
        items[id(i)] = item(interval, today - interval - late, {
          stability: Math.max(0.3, interval * (0.5 + random())),
        });
      }
      const cat = catalogue(n);
      const dueOf = (x: string) => at(stateOf(items), x).due;
      const servedOn = new Map<string, number>();
      let state = stateOf(items);
      const days = 14 + Math.ceil(n / 48) + 12;
      for (let day = 0; day < days; day++) {
        const grade = (): Grade =>
          answers === "miss"
            ? "wrong"
            : answers === "right"
              ? "right"
              : random() < 0.5
                ? "unknown"
                : "right";
        const r = answerSession(state, cat, today + day, grade);
        for (const x of r.session.due)
          if (!servedOn.has(x)) servedOn.set(x, today + day);
        state = r.state;
      }
      for (const x of cat) {
        const bound = Math.max(today, dueOf(x) + 14) + Math.ceil((n - 1) / 48);
        const got = servedOn.get(x);
        assert.ok(
          got !== undefined && got <= bound,
          `${answers}: ${x} due ${dueOf(x)} served ${got}, bound ${bound}`,
        );
      }
    }
  }
});

// --- Properties, by hand -------------------------------------------------------------

test("property: random study with breaks and reopenings never loses or doubles an item and stays within the limits", () => {
  const random = rng(11);
  const grades: Grade[] = ["right", "nearly", "wrong", "unknown"];
  for (let round = 0; round < 25; round++) {
    const n = 20 + Math.floor(random() * 400);
    const cat = catalogue(n);
    let state = emptyState();
    let today = T;
    for (
      let day = 0;
      day < 30;
      day++, today += 1 + (random() < 0.15 ? Math.floor(random() * 20) : 0)
    ) {
      const shownToday = new Set<string>();
      let reviews = 0;
      let news = 0;
      const opens = 1 + Math.floor(random() * 3);
      for (let open = 0; open < opens; open++) {
        const s = buildSession({ state, catalogue: cat, today });
        const shown = [...s.due, ...s.newItems];
        assert.equal(
          new Set(shown).size,
          shown.length,
          "an item appears twice in a session",
        );
        const seenBefore = Object.keys(state.items).length;
        const dueTotal = Object.entries(state.items).filter(
          ([k, v]) => v.due <= today && cat.includes(k),
        ).length;
        assert.equal(s.due.length + s.backlog, dueTotal);
        for (const x of s.newItems) assert.equal(state.items[x], undefined);
        for (const x of shown) {
          if (random() < 0.15) continue; // the learner leaves part of it for later
          assert.ok(!shownToday.has(x), `${x} asked twice on one day`);
          shownToday.add(x);
          if (s.newItems.includes(x)) news++;
          else reviews++;
          state = review(
            state,
            x,
            grades[Math.floor(random() * 4)] ?? "right",
            today,
          );
        }
        for (const x of correctionItems(state, today, cat))
          if (random() < 0.8) state = correct(state, x, "right", today);
        assert.ok(reviews <= 48, `reviews ${reviews}`);
        assert.ok(news <= 18, `new ${news}`);
        assert.ok(state.daily.corrections <= 12);
        assert.ok(
          Object.keys(state.items).length >= seenBefore,
          "an item was lost",
        );
        state = roundTrip(state);
      }
      for (const v of Object.values(state.items)) {
        assert.ok(v.interval >= 1 && v.interval <= 180);
        assert.equal(v.due, v.last + v.interval);
      }
    }
  }
});

// --- 180 days with a seeded learner ---------------------------------------------------

test("the simulated learner never gets more than 48 reviews a day, in any pattern", () => {
  for (const pattern of [
    "daily",
    "week",
    "month",
    "reopen3",
    "allMiss",
  ] as const) {
    for (const accuracy of pattern === "allMiss" ? [0] : [0.7, 0.9]) {
      const r = simulate({ seed: 7, accuracy, pattern });
      assert.ok(
        r.peakReviews <= 48,
        `${pattern} ${accuracy}: ${r.peakReviews}`,
      );
      assert.ok(r.peakCorrections <= 12);
      assert.equal(r.itemsLost, 0);
      assert.equal(r.itemsIntroduced, r.itemsMet);
      assert.equal(r.days, 180);
    }
  }
});

test('the simulation says "not recovered" when the pile never clears, and a number when it does', () => {
  const run = (days: number, pattern: "month" | "daily" = "month") =>
    simulate({ seed: 7, accuracy: 0.8, pattern, days });
  // The month away is days 60 to 89 of the run. The full run recovers: the pile clears after 9
  // days, and new items are offered again after 11.
  const full = run(180);
  assert.equal(full.daysToClear, 9);
  assert.equal(full.daysToNewAgain, 11);
  // Ending 9 days after the break: the pile is clear, new items are not back yet.
  const nine = run(99);
  assert.equal(nine.daysToClear, 9);
  assert.equal(nine.daysToNewAgain, "not recovered");
  // Ending 8 days after it: neither.
  const eight = run(98);
  assert.equal(eight.daysToClear, "not recovered");
  assert.equal(eight.daysToNewAgain, "not recovered");
  // A run that ends before the break begins (day 60) has nothing to recover from: 0. One day
  // into the break there is something to recover from.
  for (const days of [0, 30, 60]) {
    assert.equal(run(days).daysToClear, 0, `${days} days`);
    assert.equal(run(days).daysToNewAgain, 0, `${days} days`);
  }
  assert.equal(run(61).daysToClear, "not recovered");
  assert.equal(run(61).daysToNewAgain, "not recovered");
  // No break at all: 0.
  const none = run(180, "daily");
  assert.equal(none.daysToClear, 0);
  assert.equal(none.daysToNewAgain, 0);
});

test("in the simulation no item is more than 2 days overdue when the learner studies every day", () => {
  for (const accuracy of [0, 0.7, 0.9]) {
    const r = simulate({ seed: 3, accuracy, pattern: "daily" });
    assert.ok(r.maxLateDays <= 2, `accuracy ${accuracy}: ${r.maxLateDays}`);
  }
});
