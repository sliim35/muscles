// A seeded learner over 180 days. Run: node src/lib/schedule/simulate.ts
// The learner answers each item right with a fixed chance, whatever the interval. That is not
// a model of memory. It shows what the rule does to the daily load under a steady error rate.
import { REVIEW_CAP } from "./constants.ts";
import { correct, emptyState, type Grade, review } from "./review.ts";
import { buildSession, correctionItems } from "./session.ts";

export type Pattern = "daily" | "week" | "month";

/** The learner is away on days [from, from + length) of the 180. */
const AWAY: Record<Pattern, [number, number]> = {
  daily: [0, 0],
  week: [60, 7],
  month: [60, 30],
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
  /** Most items of every kind (reviews, new, correction) in one day. */
  peakItems: number;
  peakBacklog: number;
  /** Days from the end of the break until no due item was left over. 0 for no break. */
  daysToClear: number;
  /** Day on which new items were offered again after the break, counted from its end. */
  daysToNewAgain: number;
  itemsIntroduced: number;
  itemsLost: number;
}

export function simulate(options: {
  seed: number;
  accuracy: number;
  pattern: Pattern;
  days?: number;
  muscles?: number;
}): SimulationResult {
  const { seed, accuracy, pattern } = options;
  const days = options.days ?? 180;
  const random = mulberry32(seed);
  const catalogue = catalogueOf(options.muscles);
  const [awayFrom, awayLength] = AWAY[pattern];
  const start = 20000;
  const answer = (): Grade =>
    random() < accuracy ? "right" : random() < 0.8 ? "wrong" : "unknown";

  let state = emptyState();
  const reviewsPerDay: number[] = [];
  const studied: number[] = [];
  let peakItems = 0;
  let peakBacklog = 0;
  let daysToClear = 0;
  let daysToNewAgain = 0;
  let introduced = 0;
  for (let d = 0; d < days; d++) {
    const today = start + d;
    const away = awayLength > 0 && d >= awayFrom && d < awayFrom + awayLength;
    if (away) {
      reviewsPerDay.push(0);
      continue;
    }
    const s = buildSession({ state, catalogue, today });
    const afterBreak = awayLength > 0 && d >= awayFrom + awayLength;
    const sinceBreak = d - (awayFrom + awayLength);
    if (afterBreak) {
      if (s.backlog === 0 && daysToClear === 0) daysToClear = sinceBreak + 1;
      if (s.newItems.length > 0 && daysToNewAgain === 0)
        daysToNewAgain = sinceBreak + 1;
    }
    peakBacklog = Math.max(peakBacklog, s.backlog + s.due.length);
    const answers: Array<{ id: string; grade: Grade }> = [];
    for (const itemId of [...s.due, ...s.newItems]) {
      const grade = answer();
      state = review(state, itemId, grade, today);
      answers.push({ id: itemId, grade });
    }
    introduced += s.newItems.length;
    const again = correctionItems(answers);
    for (const itemId of again) state = correct(state, itemId, answer(), today);
    reviewsPerDay.push(s.due.length);
    studied.push(s.due.length);
    peakItems = Math.max(
      peakItems,
      s.due.length + s.newItems.length + again.length,
    );
  }
  const sorted = [...studied].sort((a, b) => a - b);
  const median = sorted.length
    ? ((sorted[Math.floor((sorted.length - 1) / 2)] ?? 0) +
        (sorted[Math.ceil((sorted.length - 1) / 2)] ?? 0)) /
      2
    : 0;
  return {
    days,
    reviewsPerDay,
    peakReviews: Math.max(0, ...reviewsPerDay),
    medianReviews: median,
    peakItems,
    peakBacklog,
    daysToClear,
    daysToNewAgain,
    itemsIntroduced: introduced,
    itemsLost: introduced - Object.keys(state.items).length,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(`Daily cap on reviews: ${REVIEW_CAP}`);
  console.log(
    "pattern  correct  peak  median  peakItems  peakPile  daysToClear  daysToNewAgain  introduced",
  );
  for (const pattern of ["daily", "week", "month"] as const)
    for (const accuracy of [0.7, 0.9]) {
      const r = simulate({ seed: 7, accuracy, pattern });
      console.log(
        [
          pattern.padEnd(7),
          `${accuracy * 100}%`.padStart(7),
          String(r.peakReviews).padStart(5),
          String(r.medianReviews).padStart(7),
          String(r.peakItems).padStart(10),
          String(r.peakBacklog).padStart(9),
          String(r.daysToClear).padStart(12),
          String(r.daysToNewAgain).padStart(15),
          String(r.itemsIntroduced).padStart(11),
        ].join(" "),
      );
    }
}
