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
  /** New items are paused while more than this many items are due. */
  newPauseAbove: number;
  /** Places in the daily reviews kept for the items that have waited longest. */
  fairSlots: number;
}

/**
 * Limits for a given length of the due review phase. The plan of decision 0001 has 8 minutes.
 * Reviews: minutes * 60 / 10 s. The pause is half the cap, and a quarter of the cap goes to the
 * items that have waited longest. New items and corrections keep their plan (6 and 2 minutes).
 */
export function limitsForReviewMinutes(minutes: number): Limits {
  const reviewCap = Math.floor((minutes * 60) / SECONDS_PER_REVIEW);
  return {
    reviewCap,
    /** 6 min = 360 s at 20 s per new item = 18, which is three muscles of six facts. */
    newCap: SESSION_NEW_SECONDS / SECONDS_PER_NEW_ITEM,
    /** 2 min = 120 s at 10 s = 12. */
    correctionCap: SESSION_CORRECTION_SECONDS / SECONDS_PER_REVIEW,
    newPauseAbove: Math.floor(reviewCap / 2),
    fairSlots: Math.floor(reviewCap / 4),
  };
}

/** The plan of decision 0001: 8 minutes of due reviews, so 48 a day. */
export const STANDARD_LIMITS: Limits = limitsForReviewMinutes(8);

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

/** The largest stability kept, in days. The library's default maximum interval, 100 years. */
export const MAX_STABILITY = 36_500;

/** The last day number accepted (about year 4700) and the largest counter. */
export const MAX_DAY = 1_000_000;
export const MAX_COUNT = 1_000_000;
