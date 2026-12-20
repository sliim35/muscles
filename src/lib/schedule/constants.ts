// Every number the review schedule uses. Change them here and nowhere else.
// The reasoning and the simulation are in docs/decisions/0005-review-schedule.md.

// Session plan from docs/decisions/0001-learning-strategy.md, in seconds.
// SECONDS_PER_REVIEW and SECONDS_PER_NEW_ITEM are our own estimates, not measurements.
// Replace them with real timings when learners use the app.
const SESSION_REVIEW_SECONDS = 8 * 60;
const SESSION_NEW_SECONDS = 6 * 60;
const SESSION_CORRECTION_SECONDS = 2 * 60;
const SECONDS_PER_REVIEW = 10;
const SECONDS_PER_NEW_ITEM = 20;

/** Most due reviews in one day: 8 min / 10 s = 48. */
export const REVIEW_CAP = SESSION_REVIEW_SECONDS / SECONDS_PER_REVIEW;

/** Most new items in one day: 6 min / 20 s = 18, which is three muscles of six facts. */
export const NEW_CAP = SESSION_NEW_SECONDS / SECONDS_PER_NEW_ITEM;

/** Most items in the error correction phase: 2 min / 10 s = 12. */
export const CORRECTION_CAP = SESSION_CORRECTION_SECONDS / SECONDS_PER_REVIEW;

/** New items are paused while more than this many items are due: half a day of reviews. */
export const NEW_PAUSE_ABOVE = 24;

/** Days shown in the forecast. */
export const FORECAST_DAYS = 7;

/** A day begins at 04:00 local time. */
export const DAY_START_MINUTES = 4 * 60;

/** The longest interval, in days. */
export const MAX_INTERVAL_DAYS = 180;

/** Interval after the first answer if it was right. Any other first answer gives 1. */
export const FIRST_RIGHT_DAYS = 2;

/** Interval after a right answer when the base interval is below 2 days. */
export const AFTER_SHORT_DAYS = 3;

/** Multiplier after a right answer. */
export const GROWTH = 2.2;

/** Multiplier after "nearly": the item is not a lapse, and the interval grows slowly. */
export const NEARLY_GROWTH = 1.2;

/** Share of the interval kept after a wrong answer. */
export const LAPSE_KEEP = 0.4;

/** A late right answer counts the days actually passed, up to this many times the interval. */
export const LATE_LIMIT = 2;
