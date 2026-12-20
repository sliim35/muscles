import { MAX_COUNT, MAX_DAY, MAX_INTERVAL_DAYS } from "./constants.ts";
import { checkDay } from "./day.ts";
import { MEMORY_BOUNDS, rate } from "./fsrs.ts";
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
  /** Day of the first answer. It never changes, and the day's new items are counted from it. */
  first: number;
  /** Day of the last review. */
  last: number;
  /** How many times the answer was wrong. Recorded only: it does not change the schedule. */
  wrong: number;
  /** How many times the learner answered "I don't know". Recorded only. */
  unknown: number;
}

/**
 * What was done on the schedule day `day`, the day of the latest review. The reviews and new
 * items of the day are counted from the items (`last` and `first`), so they cannot disagree
 * with them. Only what the items cannot show is kept here.
 */
export interface DailyState {
  day: number;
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
    daily: { day: 0, corrections: 0, missed: [] },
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
    : { day, corrections: 0, missed: [] };
}

/**
 * The order in which the missed items of `daily` are corrected. Before the first attempt of the
 * day the list is the missed items in the order of the first miss, started at a place that
 * follows from the day number and is spread evenly over time (two days can share a start), so
 * that when more items are missed than there are attempts, every item gets its turn. Without it
 * the same first items would take every attempt, every day. After the first attempt the stored
 * list is the queue: a right answer takes an item off it, a miss puts it at the back.
 */
export function correctionQueue(daily: DailyState): string[] {
  const n = daily.missed.length;
  if (daily.corrections > 0 || n < 2) return daily.missed;
  const start = Math.floor(
    ((Math.imul(daily.day, 0x9e3779b1) >>> 0) / 4294967296) * n,
  );
  return [...daily.missed.slice(start), ...daily.missed.slice(0, start)];
}

/** The clock never goes back: a day before the last recorded one counts as the last one. */
export function effectiveDay(state: ScheduleState, today: number): number {
  return Math.max(today, state.daily.day);
}

/**
 * What the items show was done on `day`: reviews of items seen before, and new items met.
 * An item answered twice on one day takes one place.
 */
export function doneOn(state: ScheduleState, day: number) {
  let reviews = 0;
  let introduced = 0;
  for (const v of Object.values(state.items)) {
    if (v.last !== day) continue;
    if (v.first === day) introduced++;
    else reviews++;
  }
  return { reviews, introduced };
}

/**
 * Records one answer and returns a new state. Nothing else in the state changes except the
 * record of the day.
 *
 * `today` is the schedule day of the session the question came from (`Session.day`). Pass that,
 * not the clock: an answer to a plan made yesterday then belongs to yesterday, and the day that
 * has begun since is built from a fresh session.
 *
 * - `right` is a good recall, `nearly` a successful recall with a slip. Both lengthen the interval
 *   (below the ceiling), and `nearly` never by more than `right`.
 * - `wrong` and `unknown` are the same failed recall. The item is due tomorrow, and the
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
        first: old?.first ?? day,
        last: day,
        wrong: grade === "wrong" ? bump(old?.wrong ?? 0) : (old?.wrong ?? 0),
        unknown:
          grade === "unknown" ? bump(old?.unknown ?? 0) : (old?.unknown ?? 0),
      },
    },
    daily: { day, corrections: daily.corrections, missed },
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
  const rest = correctionQueue(daily).filter((x) => x !== itemId);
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
  "first",
  "last",
  "wrong",
  "unknown",
];
const DAILY_KEYS = ["day", "corrections", "missed"];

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

function ranged(
  value: unknown,
  min: number,
  max: number,
  what: string,
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  )
    throw new Error(`${what} is not a number from ${min} to ${max}`);
  return value;
}

/**
 * Checks data read from storage or an import and returns it as a state. Throws on anything
 * unexpected: unknown fields, numbers outside what the model accepts, dates that do not agree,
 * a day record that contradicts the items. Items that no catalogue lists any more are valid.
 *
 * Every state accepted here can be reviewed with every grade on every later day, and the result
 * can be parsed again. This guards against damage. It cannot stop someone who edits the file with
 * care: they can still lower `corrections`, move a `first` day back, or make up a consistent item.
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
  let latest = 0;
  for (const [itemId, value] of Object.entries(data.items)) {
    if (!isItemId(itemId)) throw new Error(`Bad item ID in state: ${itemId}`);
    if (!isPlain(value)) throw new Error(`Bad item in state: ${itemId}`);
    sameKeys(value, ITEM_KEYS, `Item ${itemId}`);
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
    const first = whole(value.first, 0, last, `${itemId} first`);
    items[itemId] = {
      stability: ranged(
        value.stability,
        MEMORY_BOUNDS.stabilityMin,
        MEMORY_BOUNDS.stabilityMax,
        `${itemId} stability`,
      ),
      difficulty: ranged(
        value.difficulty,
        MEMORY_BOUNDS.difficultyMin,
        MEMORY_BOUNDS.difficultyMax,
        `${itemId} difficulty`,
      ),
      interval,
      due,
      first,
      last,
      wrong: whole(value.wrong, 0, MAX_COUNT, `${itemId} wrong`),
      unknown: whole(value.unknown, 0, MAX_COUNT, `${itemId} unknown`),
    };
    latest = Math.max(latest, last);
  }
  // The recorded day is the day of the latest review: that is how every review sets it.
  if (day !== latest)
    throw new Error("The recorded day is not the day of the latest review");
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
    if (v.wrong + v.unknown < 1 || v.interval !== 1)
      throw new Error(`${x} is listed as missed but was not failed today`);
    seen.add(x);
  }
  const corrections = whole(
    rawDaily.corrections,
    0,
    MAX_COUNT,
    "daily.corrections",
  );
  // A mistake today leaves an item reviewed today with a failed counter, and either a one-day
  // interval (a miss is due tomorrow) or a first answer today. An item with an older mistake that
  // was answered right today shows neither.
  if (
    corrections > 0 &&
    !Object.values(items).some(
      (v) =>
        v.last === day &&
        v.wrong + v.unknown > 0 &&
        (v.interval === 1 || v.first === day),
    )
  )
    throw new Error(
      "Correction attempts are recorded but no item was failed today",
    );
  return {
    version: 1,
    items,
    daily: { day, corrections, missed: missed as string[] },
  };
}
