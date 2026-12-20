// Every number the review schedule uses. Change them here and nowhere else.
// The reasoning and the simulation are in docs/decisions/0005-review-schedule.md.

// Session plan from docs/decisions/0001-learning-strategy.md, in seconds.
// SECONDS_PER_REVIEW and SECONDS_PER_NEW_ITEM are our own estimates, not measurements.
// Replace them with real timings when learners use the app.
const SESSION_NEW_SECONDS = 6 * 60;
const SESSION_CORRECTION_SECONDS = 2 * 60;
const SECONDS_PER_REVIEW = 10;
const SECONDS_PER_NEW_ITEM = 20;

/** The limits of one schedule day. */
export interface Limits {
  /** Most due reviews in a day. */
  reviewCap: number;
  /** Most new items in a day. */
  newCap: number;
  /** Most attempts in the error correction phase in a day. */
  correctionCap: number;
  /** New items are paused while more than this many items are due. At most `reviewCap`. */
  newPauseAbove: number;
}

/** The largest value a limit may have. */
export const MAX_LIMIT = 1000;

const LIMIT_KEYS = ["reviewCap", "newCap", "correctionCap", "newPauseAbove"];

/** Throws `RangeError` unless `limits` is a whole, bounded and consistent set of limits. */
export function checkLimits(limits: unknown): asserts limits is Limits {
  if (typeof limits !== "object" || limits === null || Array.isArray(limits))
    throw new RangeError("Limits are not an object");
  const raw = limits as Record<string, unknown>;
  if (Object.keys(raw).sort().join(",") !== [...LIMIT_KEYS].sort().join(","))
    throw new RangeError(
      `Limits have the wrong fields: ${Object.keys(raw).join(",")}`,
    );
  for (const key of LIMIT_KEYS) {
    const v = raw[key];
    if (
      typeof v !== "number" ||
      !Number.isSafeInteger(v) ||
      v < 0 ||
      v > MAX_LIMIT
    )
      throw new RangeError(
        `Limit ${key} is not a whole number from 0 to ${MAX_LIMIT}: ${String(v)}`,
      );
  }
  if ((raw.newPauseAbove as number) > (raw.reviewCap as number))
    throw new RangeError("newPauseAbove is above reviewCap");
}

/** Limits for a given number of seconds of due reviews, with the plan's new items and corrections. */
export function limitsForReviewSeconds(reviewSeconds: number): Limits {
  const reviewCap = Math.floor(reviewSeconds / SECONDS_PER_REVIEW);
  const limits = {
    reviewCap,
    /** 6 min = 360 s at 20 s per new item = 18, which is three muscles of six facts. */
    newCap: SESSION_NEW_SECONDS / SECONDS_PER_NEW_ITEM,
    /** 2 min = 120 s at 10 s = 12. */
    correctionCap: SESSION_CORRECTION_SECONDS / SECONDS_PER_REVIEW,
    /** Half of the cap: new items start only when at most half a day of reviews is due. */
    newPauseAbove: Math.floor(reviewCap / 2),
  };
  checkLimits(limits);
  return limits;
}

/** The plan of decision 0001: 8 minutes of due reviews, so 48 a day. */
export const STANDARD_LIMITS: Limits = Object.freeze(
  limitsForReviewSeconds(8 * 60),
);

/**
 * Items answered badly are due again tomorrow, so they join the pile. The order of the day is
 * the due day minus up to this many days for the items least likely to be remembered.
 */
export const URGENCY_DAYS = 14;

/** Days shown in the forecast. */
export const FORECAST_DAYS = 7;

/** A day begins at 04:00 local time. */
export const DAY_START_MINUTES = 4 * 60;

/** The longest interval, in days. */
export const MAX_INTERVAL_DAYS = 180;

/**
 * The share of items the learner should still remember when they come back. FSRS plans each
 * interval for this chance of recall. 90% is the library's default, and the page "ABC of FSRS"
 * calls 70% to 97% reasonable, with more reviews for a higher number.
 */
export const DESIRED_RETENTION = 0.9;

/** The last day number accepted (about year 4700) and the largest counter. */
export const MAX_DAY = 1_000_000;
export const MAX_COUNT = 1_000_000;
