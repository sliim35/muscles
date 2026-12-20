import {
  AFTER_SHORT_DAYS,
  FIRST_RIGHT_DAYS,
  GROWTH,
  LAPSE_KEEP,
  LATE_LIMIT,
  MAX_INTERVAL_DAYS,
  NEARLY_GROWTH,
} from "./constants.ts";
import { checkDay } from "./day.ts";

export type Grade = "right" | "nearly" | "wrong" | "unknown";
export const GRADES: readonly Grade[] = ["right", "nearly", "wrong", "unknown"];

/** One item: a fact or a name question of one muscle. Days are whole day numbers. */
export interface ItemState {
  /** Days between the last review and the next. At least 1. */
  interval: number;
  /** Day on which the item is next due. */
  due: number;
  /** Day of the last review. */
  last: number;
  /** How many times the item was answered wrong or "I don't know". */
  lapses: number;
}

/** What issue 15 saves. Plain JSON. */
export interface ScheduleState {
  version: 1;
  items: Record<string, ItemState>;
}

const ITEM_ID = /^[a-z0-9-]+\/[a-z0-9-]+$/;

export function emptyState(): ScheduleState {
  return { version: 1, items: {} };
}

export function checkItemId(itemId: unknown): asserts itemId is string {
  if (typeof itemId !== "string" || !ITEM_ID.test(itemId))
    throw new RangeError(
      `Not an item ID (muscle ID/question ID): ${String(itemId)}`,
    );
}

function checkGrade(grade: unknown): asserts grade is Grade {
  if (!GRADES.includes(grade as Grade))
    throw new RangeError(`Not a grade: ${String(grade)}`);
}

function capped(days: number): number {
  return Math.min(MAX_INTERVAL_DAYS, Math.max(1, days));
}

/** Records one answer and returns a new state. Nothing else in the state changes. */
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
  // The clock may go back: never count negative days.
  const day = old ? Math.max(today, old.last) : today;
  let interval: number;
  let lapses = old?.lapses ?? 0;
  if (!old) {
    interval = grade === "right" ? FIRST_RIGHT_DAYS : 1;
    if (grade === "wrong" || grade === "unknown") lapses += 1;
  } else {
    const passed = day - old.last;
    const base = Math.max(
      old.interval,
      Math.min(passed, LATE_LIMIT * old.interval),
    );
    if (grade === "right") {
      interval =
        base < 2
          ? AFTER_SHORT_DAYS
          : Math.max(base + 1, Math.round(base * GROWTH));
    } else if (grade === "nearly") {
      interval = Math.max(old.interval, Math.round(base * NEARLY_GROWTH));
    } else if (grade === "wrong") {
      interval = Math.floor(old.interval * LAPSE_KEEP);
      lapses += 1;
    } else {
      interval = 1;
      lapses += 1;
    }
  }
  interval = capped(interval);
  return {
    version: 1,
    items: {
      ...state.items,
      [itemId]: { interval, due: day + interval, last: day, lapses },
    },
  };
}

/**
 * Records an answer in the error correction phase. A right or nearly right answer changes
 * nothing. A miss makes the item due tomorrow. The lapse was already counted.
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
  const old = state.items[itemId];
  if (!old || grade === "right" || grade === "nearly") return state;
  const day = Math.max(today, old.last);
  return {
    version: 1,
    items: {
      ...state.items,
      [itemId]: { ...old, interval: 1, due: day + 1, last: day },
    },
  };
}

/** Checks data read from storage or an import. Throws on anything unexpected. */
export function parseState(data: unknown): ScheduleState {
  if (typeof data !== "object" || data === null || Array.isArray(data))
    throw new Error("Schedule state is not an object");
  const raw = data as Record<string, unknown>;
  if (raw.version !== 1)
    throw new Error(
      `Unsupported schedule state version: ${String(raw.version)}`,
    );
  const rawItems = raw.items;
  if (
    typeof rawItems !== "object" ||
    rawItems === null ||
    Array.isArray(rawItems)
  )
    throw new Error("Schedule state has no items");
  const items: Record<string, ItemState> = {};
  for (const [itemId, value] of Object.entries(rawItems)) {
    if (!ITEM_ID.test(itemId))
      throw new Error(`Bad item ID in state: ${itemId}`);
    const v = value as Record<string, unknown> | null;
    if (typeof v !== "object" || v === null)
      throw new Error(`Bad item in state: ${itemId}`);
    const { interval, due, last, lapses } = v;
    if (
      !Number.isSafeInteger(interval) ||
      (interval as number) < 1 ||
      (interval as number) > MAX_INTERVAL_DAYS ||
      !Number.isSafeInteger(due) ||
      !Number.isSafeInteger(last) ||
      !Number.isSafeInteger(lapses) ||
      (lapses as number) < 0
    )
      throw new Error(`Bad numbers in state for ${itemId}`);
    items[itemId] = {
      interval: interval as number,
      due: due as number,
      last: last as number,
      lapses: lapses as number,
    };
  }
  return { version: 1, items };
}
