// The only file that touches ts-fsrs. FSRS-6 with its default parameters, no fuzzing, no learning
// steps, and plain numbers as time: we pass the days since the last review as the time.
import { defineScheduler, numericChrono, Rating } from "ts-fsrs";
import {
  schedulerDesiredRetentionMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerScheduledDaysMiddleware,
} from "ts-fsrs/middlewares";
import {
  FSRS6_DEFAULT_WEIGHTS,
  FSRS6_MODEL_BOUNDS,
  FSRS6Model,
} from "ts-fsrs/models/fsrs-6";
import { DESIRED_RETENTION, MAX_INTERVAL_DAYS } from "./constants.ts";

/** The range of memory values the installed model accepts: stability and difficulty. */
export const MEMORY_BOUNDS = {
  stabilityMin: FSRS6_MODEL_BOUNDS.sMin,
  stabilityMax: FSRS6_MODEL_BOUNDS.sMax,
  difficultyMin: FSRS6_MODEL_BOUNDS.dMin,
  difficultyMax: FSRS6_MODEL_BOUNDS.dMax,
};

const scheduler = defineScheduler({ model: FSRS6Model, chrono: numericChrono })
  .use(schedulerDesiredRetentionMiddleware)
  .use(schedulerScheduledDaysMiddleware)
  .use(schedulerMaximumIntervalMiddleware)
  .create({
    config: {
      weights: FSRS6_DEFAULT_WEIGHTS,
      enableShortTerm: false,
      numRelearningSteps: 0,
      desiredRetention: DESIRED_RETENTION,
      maximumInterval: MAX_INTERVAL_DAYS,
    },
  });

/** What the library remembers about an item. */
export interface Memory {
  stability: number;
  difficulty: number;
}

export type Rated = "again" | "hard" | "good";
const RATING = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good };

function card(memory: Memory | null) {
  if (!memory) return scheduler.newCard({ now: 0 });
  return {
    stability: memory.stability,
    difficulty: memory.difficulty,
    state: 2,
    scheduleStatus: "review",
    scheduledDays: 1,
  } as ReturnType<typeof scheduler.newCard>;
}

/**
 * The library's answer for one rating: the new memory and the interval it plans in days.
 * `elapsedDays` is the whole days since the last review, 0 for a new item.
 */
export function rate(
  memory: Memory | null,
  rating: Rated,
  elapsedDays: number,
): Memory & { interval: number } {
  const result = scheduler.review({
    card: card(memory),
    grade: RATING[rating],
    now: memory ? elapsedDays : 0,
  }).card;
  return {
    stability: Math.min(
      MEMORY_BOUNDS.stabilityMax,
      Math.max(MEMORY_BOUNDS.stabilityMin, result.stability),
    ),
    difficulty: Math.min(
      MEMORY_BOUNDS.difficultyMax,
      Math.max(MEMORY_BOUNDS.difficultyMin, result.difficulty),
    ),
    interval: result.scheduledDays,
  };
}

/** The chance to recall an item after `elapsedDays` days, from 0 to 1. */
export function recallChance(memory: Memory, elapsedDays: number): number {
  return scheduler.model.forgettingCurve(card(memory), elapsedDays);
}
