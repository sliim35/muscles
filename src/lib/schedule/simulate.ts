// A seeded learner over 180 days. Run: node src/lib/schedule/simulate.ts
// The learner answers each item right with a fixed chance, whatever the interval. That is not
// a model of memory. It shows what the rule does to the daily load under a steady error rate.
import {
  type Limits,
  limitsForReviewSeconds,
  STANDARD_LIMITS,
} from "./constants.ts";
import {
  buildSession,
  correct,
  correctionItems,
  emptyState,
  type Grade,
  review,
  type ScheduleState,
} from "./index.ts";

/** Limits for a number of minutes of due reviews, at least one. New items and corrections keep the plan. */
export function limitsForReviewMinutes(minutes: number): Limits {
  if (!(minutes >= 1))
    throw new RangeError(`Not a number of minutes: ${String(minutes)}`);
  return limitsForReviewSeconds(minutes * 60);
}

/** The items that were met and are no longer in the state. Must always be empty. */
export function lostItems(
  known: ReadonlySet<string>,
  state: ScheduleState,
): string[] {
  return [...known].filter((x) => state.items[x] === undefined);
}

/** What a recovery time says when the run ended before the learner recovered. Never 0. */
export const NOT_RECOVERED = "not recovered";

export type Pattern = "daily" | "week" | "month" | "reopen3" | "allMiss";

/** The learner is away on days [from, from + length) of the 180. */
const AWAY: Record<Pattern, [number, number]> = {
  daily: [0, 0],
  week: [60, 7],
  month: [60, 30],
  reopen3: [0, 0],
  allMiss: [0, 0],
};

const KINDS = ["origin", "insertion", "nerve", "artery", "action", "clinical"];

export function catalogueOf(muscles = 240): string[] {
  const out: string[] = [];
  for (let m = 0; m < muscles; m++)
    for (const kind of KINDS) out.push(`ta2-${2000 + m}/${kind}-1`);
  return out;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SimulationResult {
  days: number;
  /** Due reviews answered on each day, 0 on days away. */
  reviewsPerDay: number[];
  peakReviews: number;
  /** Median over the days the learner studied. */
  medianReviews: number;
  /** Most correction attempts in one day. */
  peakCorrections: number;
  /** Most items of every kind (reviews, new, corrections) in one day. */
  peakItems: number;
  /** Most items due at the start of a day. */
  peakPile: number;
  /**
   * Days from the end of the break until the pile fits one day. 0 for no break, and
   * "not recovered" when the run ends before it does.
   */
  daysToClear: number | typeof NOT_RECOVERED;
  /**
   * Days from the end of the break until new items were offered again. 0 for no break, and
   * "not recovered" when the run ends before they were.
   */
  daysToNewAgain: number | typeof NOT_RECOVERED;
  /** Items the learner has met by the end. */
  itemsMet: number;
  /** The longest an item was overdue when it was asked, in days. */
  maxLateDays: number;
  /** Items that were introduced, counted when they were offered. */
  itemsIntroduced: number;
  /** Introduced items that are missing from the final state. */
  itemsLost: number;
}

export function simulate(options: {
  seed: number;
  accuracy: number;
  pattern: Pattern;
  days?: number;
  muscles?: number;
  limits?: Limits;
}): SimulationResult {
  const { seed, accuracy, pattern } = options;
  const days = options.days ?? 180;
  const limits = options.limits ?? STANDARD_LIMITS;
  const random = mulberry32(seed);
  const catalogue = catalogueOf(options.muscles);
  const [awayFrom, awayLength] = AWAY[pattern];
  const opens = pattern === "reopen3" ? 3 : 1;
  const start = 20000;
  // 10% of right answers are "nearly", 20% of misses are "I don't know".
  const answer = (): Grade =>
    random() < accuracy
      ? random() < 0.1
        ? "nearly"
        : "right"
      : random() < 0.8
        ? "wrong"
        : "unknown";

  let state = emptyState();
  const reviewsPerDay: number[] = [];
  const studied: number[] = [];
  let peakItems = 0;
  let peakCorrections = 0;
  let peakPile = 0;
  // 0 means "no break". With a break, a time of 0 means "not found yet".
  let daysToClear = 0;
  let daysToNewAgain = 0;
  let maxLateDays = 0;
  const known = new Set<string>();
  for (let d = 0; d < days; d++) {
    const today = start + d;
    const away = awayLength > 0 && d >= awayFrom && d < awayFrom + awayLength;
    if (away) {
      reviewsPerDay.push(0);
      continue;
    }
    let reviews = 0;
    let items = 0;
    for (let open = 0; open < opens; open++) {
      const s = buildSession({ state, catalogue, today, limits });
      if (open === 0) {
        const sinceBreak = d - (awayFrom + awayLength);
        if (awayLength > 0 && sinceBreak >= 0) {
          if (s.backlog === 0 && daysToClear === 0)
            daysToClear = sinceBreak + 1;
          if (s.newItems.length > 0 && daysToNewAgain === 0)
            daysToNewAgain = sinceBreak + 1;
        }
        peakPile = Math.max(peakPile, s.backlog + s.due.length);
      }
      for (const itemId of s.due) {
        const v = state.items[itemId];
        if (v) maxLateDays = Math.max(maxLateDays, today - v.due);
        state = review(state, itemId, answer(), s.day);
      }
      for (const itemId of s.newItems) {
        known.add(itemId);
        state = review(state, itemId, answer(), s.day);
      }
      reviews += s.due.length;
      items += s.due.length + s.newItems.length;
      for (const itemId of correctionItems(state, s.day, catalogue, limits)) {
        state = correct(state, itemId, answer(), s.day);
        items += 1;
      }
    }
    reviewsPerDay.push(reviews);
    studied.push(reviews);
    peakCorrections = Math.max(peakCorrections, state.daily.corrections);
    peakItems = Math.max(peakItems, items);
  }
  const sorted = [...studied].sort((a, b) => a - b);
  const median = sorted.length
    ? ((sorted[Math.floor((sorted.length - 1) / 2)] ?? 0) +
        (sorted[Math.ceil((sorted.length - 1) / 2)] ?? 0)) /
      2
    : 0;
  // A run that ends before the break begins has nothing to recover from.
  const enteredBreak = awayLength > 0 && days > awayFrom;
  const met = Object.keys(state.items).length;
  return {
    days,
    reviewsPerDay,
    peakReviews: Math.max(0, ...reviewsPerDay),
    medianReviews: median,
    peakCorrections,
    peakItems,
    peakPile,
    daysToClear:
      enteredBreak && daysToClear === 0 ? NOT_RECOVERED : daysToClear,
    daysToNewAgain:
      enteredBreak && daysToNewAgain === 0 ? NOT_RECOVERED : daysToNewAgain,
    itemsMet: met,
    itemsIntroduced: known.size,
    maxLateDays,
    itemsLost: lostItems(known, state).length,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows: string[] = [];
  const header =
    "reviews  pattern   correct  peak  median  peakItems  peakPile  clear  newAgain  met  maxLate";
  const line = (minutes: number, pattern: Pattern, accuracy: number) => {
    const limits =
      minutes === 8 ? STANDARD_LIMITS : limitsForReviewMinutes(minutes);
    const r = simulate({ seed: 7, accuracy, pattern, limits });
    rows.push(
      [
        `${minutes} min`.padEnd(8),
        pattern.padEnd(8),
        `${Math.round(accuracy * 100)}%`.padStart(8),
        String(r.peakReviews).padStart(5),
        String(r.medianReviews).padStart(7),
        String(r.peakItems).padStart(10),
        String(r.peakPile).padStart(9),
        String(r.daysToClear).padStart(6),
        String(r.daysToNewAgain).padStart(9),
        String(r.itemsMet).padStart(5),
        String(r.maxLateDays).padStart(8),
      ].join(" "),
    );
  };
  for (const pattern of ["daily", "week", "month", "reopen3"] as const)
    for (const accuracy of [0.7, 0.8, 0.9]) line(8, pattern, accuracy);
  line(8, "allMiss", 0);
  for (const minutes of [12, 15])
    for (const accuracy of [0.7, 0.8, 0.9]) line(minutes, "daily", accuracy);
  console.log(header);
  console.log(rows.join("\n"));
}
