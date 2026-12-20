// Unit tests for the review schedule. Written before the code.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CORRECTION_CAP,
  FORECAST_DAYS,
  MAX_INTERVAL_DAYS,
  NEW_CAP,
  NEW_PAUSE_ABOVE,
  REVIEW_CAP,
} from "./constants.ts";
import { dayNumber } from "./day.ts";
import {
  correct,
  emptyState,
  type Grade,
  parseState,
  review,
  type ScheduleState,
} from "./review.ts";
import { buildSession, correctionItems } from "./session.ts";
import { simulate } from "./simulate.ts";

const T = 20000;
const id = (n: number) =>
  `ta2-${2000 + Math.floor(n / 6)}/origin-${(n % 6) + 1}`;
const catalogue = (n: number) => Array.from({ length: n }, (_, i) => id(i));

/** A state in which item `n` has a given interval, last seen at `last`. */
function withItem(
  itemId: string,
  interval: number,
  last: number,
  lapses = 0,
): ScheduleState {
  return {
    version: 1,
    items: { [itemId]: { interval, due: last + interval, last, lapses } },
  };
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

// --- Days ---------------------------------------------------------------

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
});

test("the time zone offset moves the day boundary", () => {
  const t = Date.UTC(2026, 11, 20, 22, 0); // 22:00 UTC is 02:00 the next day at UTC+4 (+240)
  assert.equal(dayNumber(t, 240), dayNumber(t, 0) - 0); // before 04:00 local: same schedule day
  assert.equal(dayNumber(t + 3 * 3600e3, 240), dayNumber(t, 240) + 1);
});

test("bad example: an invalid time or offset is refused", () => {
  assert.throws(() => dayNumber(Number.NaN, 0), RangeError);
  assert.throws(() => dayNumber(Number.POSITIVE_INFINITY, 0), RangeError);
  assert.throws(() => dayNumber(0, 900), RangeError);
  assert.throws(() => dayNumber(0, Number.NaN), RangeError);
  assert.throws(
    () => dayNumber("2026-12-20" as unknown as number, 0),
    RangeError,
  );
});

// --- One item -------------------------------------------------------------

test("the first right answer schedules the item and later right answers grow the interval", () => {
  let s = review(emptyState(), id(0), "right", T);
  const seen: number[] = [s.items[id(0)]?.interval ?? 0];
  for (let k = 1; k <= 8; k++) {
    const item = s.items[id(0)];
    assert.ok(item);
    s = review(s, id(0), "right", item.due);
    seen.push(s.items[id(0)]?.interval ?? 0);
  }
  for (let k = 1; k < seen.length; k++) {
    const prev = seen[k - 1] ?? 0;
    const cur = seen[k] ?? 0;
    assert.ok(
      cur > prev || cur === MAX_INTERVAL_DAYS,
      `step ${k}: ${prev} -> ${cur}`,
    );
  }
  assert.equal(seen.at(-1), MAX_INTERVAL_DAYS);
});

test("a wrong answer shrinks the interval and counts one lapse", () => {
  const s = review(withItem(id(0), 40, T), id(0), "wrong", T + 40);
  const item = s.items[id(0)];
  assert.ok(item);
  assert.ok(item.interval < 40 && item.interval >= 1);
  assert.equal(item.lapses, 1);
  assert.equal(item.due, T + 40 + item.interval);
});

test("an answer of I don't know restarts the interval at one day", () => {
  const s = review(withItem(id(0), 40, T), id(0), "unknown", T + 40);
  assert.equal(s.items[id(0)]?.interval, 1);
  assert.equal(s.items[id(0)]?.lapses, 1);
});

test("nearly right grows the interval a little and is not a lapse", () => {
  const s = review(withItem(id(0), 20, T), id(0), "nearly", T + 20);
  const item = s.items[id(0)];
  assert.ok(item);
  assert.ok(item.interval >= 20);
  assert.ok(item.interval < Math.round(20 * 2));
  assert.equal(item.lapses, 0);
  const right = review(withItem(id(0), 20, T), id(0), "right", T + 20).items[
    id(0)
  ];
  assert.ok(right && right.interval > item.interval);
});

test("a first wrong or unknown answer is due tomorrow", () => {
  for (const g of ["wrong", "unknown", "nearly"] as Grade[]) {
    assert.equal(review(emptyState(), id(0), g, T).items[id(0)]?.interval, 1);
    assert.equal(review(emptyState(), id(0), g, T).items[id(0)]?.due, T + 1);
  }
});

test("a late right answer grows from the days that passed, with a limit", () => {
  const onTime = review(withItem(id(0), 10, T), id(0), "right", T + 10).items[
    id(0)
  ];
  const late = review(withItem(id(0), 10, T), id(0), "right", T + 15).items[
    id(0)
  ];
  const veryLate = review(withItem(id(0), 10, T), id(0), "right", T + 400)
    .items[id(0)];
  const twice = review(withItem(id(0), 10, T), id(0), "right", T + 20).items[
    id(0)
  ];
  assert.ok(onTime && late && veryLate && twice);
  assert.ok(late.interval > onTime.interval);
  assert.equal(veryLate.interval, twice.interval);
});

test("the interval never passes the maximum", () => {
  const s = review(
    withItem(id(0), MAX_INTERVAL_DAYS, T),
    id(0),
    "right",
    T + 999,
  );
  assert.equal(s.items[id(0)]?.interval, MAX_INTERVAL_DAYS);
});

test("review returns a new state and leaves the old one and other items alone", () => {
  const before = review(withItem(id(1), 5, T), id(2), "right", T);
  const frozen = JSON.stringify(before);
  const after = review(before, id(1), "wrong", T + 5);
  assert.equal(JSON.stringify(before), frozen);
  assert.deepEqual(after.items[id(2)], before.items[id(2)]);
});

test("bad example: the clock goes back, so the interval is not negative", () => {
  const s = review(withItem(id(0), 10, T + 100), id(0), "right", T);
  const item = s.items[id(0)];
  assert.ok(item);
  assert.ok(item.interval >= 1);
  assert.ok(item.due >= T + 100);
  assert.ok(item.last >= T + 100);
});

test("bad example: a malformed item ID, grade or day is refused", () => {
  assert.throws(() => review(emptyState(), "origin-1", "right", T), RangeError);
  assert.throws(() => review(emptyState(), "A/B C", "right", T), RangeError);
  assert.throws(
    () => review(emptyState(), id(0), "good" as Grade, T),
    RangeError,
  );
  assert.throws(
    () => review(emptyState(), id(0), "right", Number.NaN),
    RangeError,
  );
  assert.throws(() => review(emptyState(), id(0), "right", 1.5), RangeError);
});

test("error correction: a right answer changes nothing, a miss makes the item due tomorrow", () => {
  const missed = review(withItem(id(0), 40, T), id(0), "wrong", T + 40);
  const same = correct(missed, id(0), "right", T + 40);
  assert.deepEqual(same, missed);
  const again = correct(missed, id(0), "wrong", T + 40);
  assert.equal(again.items[id(0)]?.interval, 1);
  assert.equal(again.items[id(0)]?.due, T + 41);
  assert.equal(again.items[id(0)]?.lapses, 1);
});

// --- Saved state -----------------------------------------------------------

test("the state is plain JSON and parses back to the same state", () => {
  let s = emptyState();
  s = review(s, id(0), "right", T);
  s = review(s, id(1), "wrong", T);
  const back = parseState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back, s);
  assert.equal(s.version, 1);
});

test("bad example: damaged or newer state is refused", () => {
  assert.throws(() => parseState(null), Error);
  assert.throws(() => parseState({ version: 2, items: {} }), /version/);
  assert.throws(() => parseState({ version: 1 }), Error);
  assert.throws(() => parseState({ version: 1, items: { bad: {} } }), Error);
  assert.throws(
    () =>
      parseState({
        version: 1,
        items: { [id(0)]: { interval: 0, due: T, last: T, lapses: 0 } },
      }),
    Error,
  );
  assert.throws(
    () =>
      parseState({
        version: 1,
        items: { [id(0)]: { interval: 3, due: "x", last: T, lapses: 0 } },
      }),
    Error,
  );
  assert.throws(
    () =>
      parseState({
        version: 1,
        items: { [id(0)]: { interval: 3, due: T, last: T, lapses: -1 } },
      }),
    Error,
  );
});

// --- The session -----------------------------------------------------------

/** `n` items, each due `lateBy` days ago with the given interval. */
function pile(
  n: number,
  interval: number,
  lateBy: number,
  today: number,
): ScheduleState {
  const items: ScheduleState["items"] = {};
  for (let i = 0; i < n; i++)
    items[id(i)] = {
      interval,
      due: today - lateBy,
      last: today - lateBy - interval,
      lapses: 0,
    };
  return { version: 1, items };
}

test("with nothing seen, a session offers new items in catalogue order and no reviews", () => {
  const s = buildSession({
    state: emptyState(),
    catalogue: catalogue(100),
    today: T,
  });
  assert.deepEqual(s.due, []);
  assert.equal(s.backlog, 0);
  assert.equal(s.newPaused, false);
  assert.deepEqual(s.newItems, catalogue(NEW_CAP));
});

test("items not yet due are not asked; items due today are", () => {
  let state = review(emptyState(), id(0), "right", T);
  state = review(state, id(1), "wrong", T);
  const day1 = buildSession({ state, catalogue: catalogue(10), today: T + 1 });
  assert.deepEqual(day1.due, [id(1)]);
  assert.ok(!day1.newItems.includes(id(0)));
});

test("a missed week does not create a wall of reviews", () => {
  // 300 items were due at the end of the week away.
  const today = T + 7;
  const state = pile(300, 7, 7, today);
  const s = buildSession({ state, catalogue: catalogue(300), today });
  assert.equal(s.due.length, REVIEW_CAP);
  assert.equal(s.backlog, 300 - REVIEW_CAP);
  assert.equal(s.newPaused, true);
  assert.deepEqual(s.newItems, []);
});

test("a missed month: the load stays at the cap day after day, nothing is lost, new items wait", () => {
  const total = 600;
  let state = pile(total, 14, 30, T + 30);
  let today = T + 30;
  let answered = 0;
  const everAsked = new Set<string>();
  let firstNewDay = -1;
  for (
    let day = 0;
    day < 60 && Object.keys(state.items).length > 0;
    day++, today++
  ) {
    const s = buildSession({ state, catalogue: catalogue(total + 50), today });
    assert.ok(
      s.due.length <= REVIEW_CAP,
      `day ${day}: ${s.due.length} reviews`,
    );
    if (s.newItems.length > 0 && firstNewDay < 0) firstNewDay = day;
    if (s.newItems.length === 0 && s.due.length === 0) break;
    for (const itemId of s.due) {
      everAsked.add(itemId);
      state = review(state, itemId, "right", today);
      answered++;
    }
    // What was not asked today is exactly what is still due: nothing disappears.
    assert.equal(dueCount(state, today), s.backlog);
  }
  assert.equal(everAsked.size, total, "every item came back");
  assert.ok(answered >= total);
  assert.ok(
    firstNewDay > 0,
    "new items stayed paused while the pile was large",
  );
});

function dueCount(state: ScheduleState, today: number): number {
  return Object.values(state.items).filter((v) => v.due <= today).length;
}

test("new items resume only when the pile is at or below the stated number", () => {
  const today = T + 10;
  const at = buildSession({
    state: pile(NEW_PAUSE_ABOVE, 5, 1, today),
    catalogue: catalogue(400),
    today,
  });
  assert.equal(at.newPaused, false);
  assert.equal(at.newItems.length, NEW_CAP);
  const over = buildSession({
    state: pile(NEW_PAUSE_ABOVE + 1, 5, 1, today),
    catalogue: catalogue(400),
    today,
  });
  assert.equal(over.newPaused, true);
  assert.equal(over.newItems.length, 0);
});

test("the most forgotten item comes first: late in proportion to its interval", () => {
  const today = T + 100;
  const state: ScheduleState = {
    version: 1,
    items: {
      "ta2-2000/origin-1": {
        interval: 100,
        due: today - 10,
        last: today - 110,
        lapses: 0,
      },
      "ta2-2000/origin-2": {
        interval: 1,
        due: today - 10,
        last: today - 11,
        lapses: 0,
      },
      "ta2-2000/origin-3": {
        interval: 5,
        due: today - 10,
        last: today - 15,
        lapses: 0,
      },
      "ta2-2000/origin-4": {
        interval: 5,
        due: today - 20,
        last: today - 25,
        lapses: 0,
      },
      "ta2-2000/origin-5": {
        interval: 5,
        due: today,
        last: today - 5,
        lapses: 0,
      },
    },
  };
  const s = buildSession({ state, catalogue: Object.keys(state.items), today });
  assert.deepEqual(s.due, [
    "ta2-2000/origin-2",
    "ta2-2000/origin-4",
    "ta2-2000/origin-3",
    "ta2-2000/origin-1",
    "ta2-2000/origin-5",
  ]);
});

test("ties are broken by due day, then by ID, so the order is always the same", () => {
  const today = T + 10;
  const state: ScheduleState = {
    version: 1,
    items: {
      "ta2-2001/origin-1": {
        interval: 5,
        due: today - 5,
        last: today - 10,
        lapses: 0,
      },
      "ta2-2000/origin-2": {
        interval: 5,
        due: today - 5,
        last: today - 10,
        lapses: 0,
      },
      "ta2-2000/origin-1": {
        interval: 5,
        due: today - 5,
        last: today - 10,
        lapses: 0,
      },
    },
  };
  const s = buildSession({ state, catalogue: Object.keys(state.items), today });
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
  const state: ScheduleState = {
    version: 1,
    items: {
      "ta2-2000/origin-1": {
        interval: 5,
        due: today - 3,
        last: today - 8,
        lapses: 0,
      },
      "ta2-2000/origin-2": {
        interval: 5,
        due: today,
        last: today - 5,
        lapses: 0,
      },
      "ta2-2000/origin-3": {
        interval: 5,
        due: today + 1,
        last: today - 4,
        lapses: 0,
      },
      "ta2-2000/origin-4": {
        interval: 5,
        due: today + 3,
        last: today - 2,
        lapses: 0,
      },
      "ta2-2000/origin-5": {
        interval: 5,
        due: today + 90,
        last: today - 2,
        lapses: 0,
      },
    },
  };
  const s = buildSession({ state, catalogue: Object.keys(state.items), today });
  assert.equal(s.forecast.length, FORECAST_DAYS);
  assert.deepEqual(s.forecast.slice(0, 4), [
    { day: today, count: 2 },
    { day: today + 1, count: 1 },
    { day: today + 2, count: 0 },
    { day: today + 3, count: 1 },
  ]);
});

test("error correction returns each missed item once, by its latest answer, within the cap", () => {
  const answers: Array<{ id: string; grade: Grade }> = [
    { id: "a-1/x-1", grade: "wrong" },
    { id: "a-1/x-2", grade: "right" },
    { id: "a-1/x-3", grade: "unknown" },
    { id: "a-1/x-1", grade: "wrong" },
    { id: "a-1/x-2", grade: "wrong" },
    { id: "a-1/x-3", grade: "right" },
    { id: "a-1/x-4", grade: "nearly" },
  ];
  assert.deepEqual(correctionItems(answers), ["a-1/x-1", "a-1/x-2"]);
  const many = Array.from({ length: CORRECTION_CAP + 5 }, (_, i) => ({
    id: `a-1/x-${i}`,
    grade: "wrong" as Grade,
  }));
  assert.equal(correctionItems(many).length, CORRECTION_CAP);
  assert.deepEqual(correctionItems([]), []);
});

test("bad example: a session with an invalid day or a repeated catalogue ID is refused or deduplicated", () => {
  assert.throws(
    () =>
      buildSession({
        state: emptyState(),
        catalogue: catalogue(3),
        today: Number.NaN,
      }),
    RangeError,
  );
  const s = buildSession({
    state: emptyState(),
    catalogue: [id(0), id(0), id(1)],
    today: T,
  });
  assert.deepEqual(s.newItems, [id(0), id(1)]);
});

// --- Properties, by hand ---------------------------------------------------

test("property: over many random states no item is lost or doubled, and the load is capped", () => {
  const random = rng(11);
  const grades: Grade[] = ["right", "nearly", "wrong", "unknown"];
  for (let round = 0; round < 40; round++) {
    const n = 20 + Math.floor(random() * 400);
    const cat = catalogue(n);
    let state = emptyState();
    let today = T;
    for (
      let day = 0;
      day < 30;
      day++, today += 1 + (random() < 0.15 ? Math.floor(random() * 20) : 0)
    ) {
      const s = buildSession({ state, catalogue: cat, today });
      const shown = [...s.due, ...s.newItems];
      assert.equal(new Set(shown).size, shown.length, "an item appears twice");
      assert.ok(s.due.length <= REVIEW_CAP);
      assert.ok(s.newItems.length <= NEW_CAP);
      const seenBefore = Object.keys(state.items).length;
      const dueTotal = Object.entries(state.items).filter(
        ([k, v]) => v.due <= today && cat.includes(k),
      ).length;
      assert.equal(s.due.length + s.backlog, dueTotal);
      for (const itemId of s.newItems)
        assert.equal(state.items[itemId], undefined);
      const answers: Array<{ id: string; grade: Grade }> = [];
      for (const itemId of shown) {
        const grade = grades[Math.floor(random() * 4)] ?? "right";
        state = review(state, itemId, grade, today);
        answers.push({ id: itemId, grade });
      }
      for (const itemId of correctionItems(answers))
        state = correct(state, itemId, "right", today);
      assert.ok(
        Object.keys(state.items).length >= seenBefore,
        "an item was lost",
      );
      for (const v of Object.values(state.items)) {
        assert.ok(v.interval >= 1 && v.interval <= MAX_INTERVAL_DAYS);
        assert.ok(v.due >= v.last);
      }
      state = parseState(JSON.parse(JSON.stringify(state)));
    }
  }
});

test("property: right never lowers an interval, wrong and unknown never raise it", () => {
  const random = rng(5);
  for (let k = 0; k < 500; k++) {
    const interval = 1 + Math.floor(random() * MAX_INTERVAL_DAYS);
    const delay = Math.floor(random() * 3 * interval);
    const base = withItem(id(0), interval, T);
    const at = T + delay;
    const iv = (g: Grade) =>
      review(base, id(0), g, at).items[id(0)]?.interval ?? 0;
    assert.ok(iv("right") >= interval, `right at ${interval}/${delay}`);
    assert.ok(iv("nearly") >= interval);
    assert.ok(iv("right") >= iv("nearly"));
    assert.ok(iv("wrong") <= interval);
    assert.ok(iv("unknown") <= interval);
  }
});

// --- 180 days with a seeded learner -----------------------------------------

test("the simulated learner never gets more than the cap in a day, in any pattern", () => {
  for (const pattern of ["daily", "week", "month"] as const) {
    for (const accuracy of [0.7, 0.9]) {
      const r = simulate({ seed: 7, accuracy, pattern });
      assert.ok(
        r.peakReviews <= REVIEW_CAP,
        `${pattern} ${accuracy}: ${r.peakReviews}`,
      );
      assert.equal(r.itemsLost, 0);
      assert.equal(r.days, 180);
    }
  }
});
