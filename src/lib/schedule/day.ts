import { DAY_START_MINUTES, MAX_DAY } from "./constants.ts";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** Throws unless `value` is a whole day number the schedule accepts. */
export function checkDay(value: unknown): asserts value is number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > MAX_DAY
  )
    throw new RangeError(`Not a day number: ${String(value)}`);
}

/**
 * The schedule day of a moment. The caller passes the offset of the device from UTC in minutes
 * (east is positive). A day begins at 04:00 local time. Two zones can differ by two days at
 * the same moment.
 */
export function dayNumber(timeMs: number, utcOffsetMinutes: number): number {
  if (typeof timeMs !== "number" || !Number.isFinite(timeMs))
    throw new RangeError(`Not a time: ${String(timeMs)}`);
  if (
    typeof utcOffsetMinutes !== "number" ||
    !Number.isFinite(utcOffsetMinutes) ||
    Math.abs(utcOffsetMinutes) > 840
  )
    throw new RangeError(`Not a time zone offset: ${String(utcOffsetMinutes)}`);
  const day = Math.floor(
    (timeMs + (utcOffsetMinutes - DAY_START_MINUTES) * MINUTE_MS) / DAY_MS,
  );
  checkDay(day);
  return day;
}
