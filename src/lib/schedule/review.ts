import {
  MAX_COUNT,
  MAX_DAY,
  MAX_INTERVAL_DAYS,
  MAX_STABILITY,
} from "./constants.ts";
import { checkDay } from "./day.ts";
import { rate } from "./fsrs.ts";
import { checkItemId, isItemId } from "./ids.ts";

/**
 * How an answer was judged (issue 12 decides which). The rating each grade is given to the
 * library, and why, is in docs/decisions/0005-review-schedule.md.
 */
export type Grade = "right" | "nearly" | "wrong" | "unknown";
export const GRADES: readonly Grade[] = ["right", "nearly", "wrong", "unknown"];

/** One item: a fact or a name question of one muscle. Days are whole day numbers. */
export interface ItemState {
  /** The library's stability in days: the time in which recall falls to the target. */
  stability: number;
  /** The library's difficulty, from 1 to 10. */
  difficulty: number;
  /** Days between the last review and the next. From 1 to 180. */
  interval: number;
  /** Day on which the item is next due. Always `last + interval`. */
  due: number;
  /** Day of the last review. */
  last: number;
  /** How many times the answer was wrong. Recorded only: it does not change the schedule. */
  wrong: number;
  /** How many times the learner answered "I don't know". Recorded only. */
  unknown: number;
}

/** What was done on one schedule day, so a limit holds when the app is reopened. */
export interface DailyState {
  day: number;
  /** Reviews of items already seen. */
  reviews: number;
  /** New items met. */
  introduced: number;
  /** Attempts in the error correction phase. */
  corrections: number;
  /** Items missed today and not yet corrected, in the order of the first miss. */
  missed: string[];
}

/** What issue 15 saves. Plain JSON. */
export interface ScheduleState {
  version: 1;
  items: Record<string, ItemState>;
  daily: DailyState;
}

export function emptyState(): ScheduleState {
  return {
    version: 1,
    items: {},
    daily: { day: 0, reviews: 0, introduced: 0, corrections: 0, missed: [] },
  };
}

export function checkGrade(grade: unknown): asserts grade is Grade {
  if (!GRADES.includes(grade as Grade))
    throw new RangeError(`Not a grade: ${String(grade)}`);
}

export const isMiss = (grade: Grade) =>
  grade === "wrong" || grade === "unknown";
const bump = (n: number) => Math.min(MAX_COUNT, n + 1);

/** The record of `day`: the saved one if it is for that day, an empty one if not. */
export function dailyFor(state: ScheduleState, day: number): DailyState {
  return state.daily.day === day
    ? state.daily
    : { day, reviews: 0, introduced: 0, corrections: 0, missed: [] };
}

/** The clock never goes back: a day before the last recorded one counts as the last one. */
export function effectiveDay(state: ScheduleState, today: number): number {
  return Math.max(today, state.daily.day);
}

/**
 * Records one answer and returns a new state. Nothing else in the state changes except the
 * record of the day.
 *
 * - `right` is a good recall, `nearly` a successful recall with a slip. Both lengthen the interval
 *   (below the ceiling), and `nearly` never by more than `right`.
 * - `wrong` and `unknown` are the same failed recall. The item comes back tomorrow, and the
 *   library lowers its memory of it. They are kept apart only in the counters.
 */
export function review(
  state: ScheduleState,
  itemId: string,
  grade: Grade,
  today: number,
): ScheduleState {
  checkItemId(itemId);
  checkGrade(grade);
  checkDay(today);
  const old = state.items[itemId];
  const day = Math.max(effectiveDay(state, today), old?.last ?? 0);
  const elapsed = old ? day - old.last : 0;
  let stability: number;
  let difficulty: number;
  let interval: number;
  if (isMiss(grade)) {
    ({ stability, difficulty } = rate(old ?? null, "again", elapsed));
    interval = 1;
  } else {
    const good = rate(old ?? null, "good", elapsed);
    const floor = old ? old.interval + 1 : 0;
    const goodInterval = Math.min(
      MAX_INTERVAL_DAYS,
      Math.max(floor, good.interval),
    );
    if (grade === "right") {
      ({ stability, difficulty } = good);
      interval = goodInterval;
    } else {
      const hard = rate(old ?? null, "hard", elapsed);
      ({ stability, difficulty } = hard);
      interval = Math.min(
        goodInterval,
        Math.max(Math.min(floor, MAX_INTERVAL_DAYS), hard.interval),
      );
    }
  }
  interval = Math.min(MAX_INTERVAL_DAYS, Math.max(1, interval));
  const daily = dailyFor(state, day);
  // A miss keeps its place in the order of the first miss. A later success takes the item off.
  const missed = isMiss(grade)
    ? daily.missed.includes(itemId)
      ? daily.missed
      : [...daily.missed, itemId]
    : daily.missed.filter((x) => x !== itemId);
  return {
    version: 1,
    items: {
      ...state.items,
      [itemId]: {
        stability,
        difficulty,
        interval,
        due: day + interval,
        last: day,
        wrong: grade === "wrong" ? bump(old?.wrong ?? 0) : (old?.wrong ?? 0),
        unknown:
          grade === "unknown" ? bump(old?.unknown ?? 0) : (old?.unknown ?? 0),
      },
    },
    daily: {
      day,
      reviews: old ? bump(daily.reviews) : daily.reviews,
      introduced: old ? daily.introduced : bump(daily.introduced),
      corrections: daily.corrections,
      missed,
    },
  };
}

/**
 * Records one attempt in the error correction phase. The item was already scheduled for tomorrow
 * when it was missed, so this changes no interval. A right or nearly right answer takes the item
 * off the list, a miss puts it at the back. An item not missed today is left alone.
 */
export function correct(
  state: ScheduleState,
  itemId: string,
  grade: Grade,
  today: number,
): ScheduleState {
  checkItemId(itemId);
  checkGrade(grade);
  checkDay(today);
  const day = effectiveDay(state, today);
  const daily = dailyFor(state, day);
  if (!daily.missed.includes(itemId)) return state;
  const rest = daily.missed.filter((x) => x !== itemId);
  return {
    ...state,
    daily: {
      ...daily,
      corrections: bump(daily.corrections),
      missed: isMiss(grade) ? [...rest, itemId] : rest,
    },
  };
}

const ITEM_KEYS = [
  "stability",
  "difficulty",
  "interval",
  "due",
  "last",
  "wrong",
  "unknown",
];
const DAILY_KEYS = ["day", "reviews", "introduced", "corrections", "missed"];

function isPlain(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sameKeys(
  value: Record<string, unknown>,
  keys: string[],
  what: string,
) {
  const got = Object.keys(value).sort().join(",");
  if (got !== [...keys].sort().join(","))
    throw new Error(`${what} has the wrong fields: ${got}`);
}

function whole(value: unknown, min: number, max: number, what: string): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new Error(`${what} is not a whole number from ${min} to ${max}`);
  return value;
}

/**
 * Checks data read from storage or an import and returns it as a state. Throws on anything
 * unexpected: unknown fields, wrong numbers, dates that do not agree. Items that no catalogue
 * lists any more are valid.
 */
export function parseState(data: unknown): ScheduleState {
  if (!isPlain(data)) throw new Error("Schedule state is not an object");
  sameKeys(data, ["version", "items", "daily"], "Schedule state");
  if (data.version !== 1)
    throw new Error(
      `Unsupported schedule state version: ${String(data.version)}`,
    );
  if (!isPlain(data.items)) throw new Error("Schedule state has no items");
  if (!isPlain(data.daily))
    throw new Error("Schedule state has no daily record");
  sameKeys(data.daily, DAILY_KEYS, "Daily record");
  const rawDaily = data.daily;
  const day = whole(rawDaily.day, 0, MAX_DAY, "daily.day");
  const items: Record<string, ItemState> = {};
  for (const [itemId, value] of Object.entries(data.items)) {
    if (!isItemId(itemId)) throw new Error(`Bad item ID in state: ${itemId}`);
    if (!isPlain(value)) throw new Error(`Bad item in state: ${itemId}`);
    sameKeys(value, ITEM_KEYS, `Item ${itemId}`);
    const stability = value.stability;
    const difficulty = value.difficulty;
    if (
      typeof stability !== "number" ||
      !Number.isFinite(stability) ||
      stability <= 0 ||
      stability > MAX_STABILITY
    )
      throw new Error(`Bad stability for ${itemId}`);
    if (
      typeof difficulty !== "number" ||
      !Number.isFinite(difficulty) ||
      difficulty < 1 ||
      difficulty > 10
    )
      throw new Error(`Bad difficulty for ${itemId}`);
    const interval = whole(
      value.interval,
      1,
      MAX_INTERVAL_DAYS,
      `${itemId} interval`,
    );
    const last = whole(value.last, 0, MAX_DAY, `${itemId} last`);
    const due = whole(
      value.due,
      1,
      MAX_DAY + MAX_INTERVAL_DAYS,
      `${itemId} due`,
    );
    if (due !== last + interval)
      throw new Error(
        `Dates of ${itemId} do not agree: due is not last + interval`,
      );
    if (last > day)
      throw new Error(`${itemId} was reviewed after the recorded day`);
    items[itemId] = {
      stability,
      difficulty,
      interval,
      due,
      last,
      wrong: whole(value.wrong, 0, MAX_COUNT, `${itemId} wrong`),
      unknown: whole(value.unknown, 0, MAX_COUNT, `${itemId} unknown`),
    };
  }
  const missed = rawDaily.missed;
  if (!Array.isArray(missed)) throw new Error("daily.missed is not a list");
  const seen = new Set<string>();
  for (const x of missed) {
    const v = typeof x === "string" ? items[x] : undefined;
    if (typeof x !== "string" || !v)
      throw new Error("A missed item is not in the state");
    if (seen.has(x)) throw new Error(`A missed item is listed twice: ${x}`);
    if (v.last !== day)
      throw new Error(`${x} was not reviewed on the recorded day`);
    seen.add(x);
  }
  return {
    version: 1,
    items,
    daily: {
      day,
      reviews: whole(rawDaily.reviews, 0, MAX_COUNT, "daily.reviews"),
      introduced: whole(rawDaily.introduced, 0, MAX_COUNT, "daily.introduced"),
      corrections: whole(
        rawDaily.corrections,
        0,
        MAX_COUNT,
        "daily.corrections",
      ),
      missed: missed as string[],
    },
  };
}
