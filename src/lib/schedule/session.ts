import { FORECAST_DAYS, type Limits, STANDARD_LIMITS } from "./constants.ts";
import { checkDay } from "./day.ts";
import { recallChance } from "./fsrs.ts";
import { checkItemId } from "./ids.ts";
import { dailyFor, effectiveDay, type ScheduleState } from "./review.ts";

export interface Session {
  /** Due items to review now. At most the reviews left in today's cap. */
  due: string[];
  /** Due items that are not in `due`. They stay due and are not changed. */
  backlog: number;
  /** Unseen items in catalogue order. Empty while new material is paused. */
  newItems: string[];
  newPaused: boolean;
  /** Items missed today that still need a correction attempt, in the order of the first miss. */
  correction: string[];
  /** Items due on each of the next days. Overdue items count on the first day. */
  forecast: Array<{ day: number; count: number }>;
}

const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Decides what to ask on `today`. `catalogue` lists every item that exists, in teaching order.
 * What was already done today (saved in the state) is taken off the day's limits, so opening the
 * app again never gives a second helping.
 *
 * Which reviews: `fairSlots` places go to the items that have waited longest (oldest due day,
 * then ID). That is the fairness rule: an item has at most `floor(place / fairSlots) + 1` days
 * to wait, `place` counting the items due before it. The other places go to the items least
 * likely to be remembered now, by the library's forgetting curve.
 */
export function buildSession(input: {
  state: ScheduleState;
  catalogue: readonly string[];
  today: number;
  limits?: Limits;
}): Session {
  const { state } = input;
  const limits = input.limits ?? STANDARD_LIMITS;
  checkDay(input.today);
  for (const itemId of input.catalogue) checkItemId(itemId);
  const day = effectiveDay(state, input.today);
  const daily = dailyFor(state, day);
  const catalogue = [...new Set(input.catalogue)];

  const dueAll = catalogue.filter((x) => {
    const v = state.items[x];
    return v !== undefined && v.due <= day;
  });
  const left = Math.max(0, limits.reviewCap - daily.reviews);
  const dueOf = (x: string) => state.items[x]?.due ?? 0;
  const oldest = [...dueAll].sort((a, b) => dueOf(a) - dueOf(b) || byId(a, b));
  const fair = oldest.slice(0, Math.min(limits.fairSlots, left));
  const taken = new Set(fair);
  const chance = new Map<string, number>();
  for (const x of dueAll) {
    const v = state.items[x];
    if (v && !taken.has(x)) chance.set(x, recallChance(v, day - v.last));
  }
  const rest = oldest
    .filter((x) => !taken.has(x))
    .sort(
      (a, b) =>
        (chance.get(a) ?? 0) - (chance.get(b) ?? 0) ||
        dueOf(a) - dueOf(b) ||
        byId(a, b),
    );
  const due = [...fair, ...rest.slice(0, left - fair.length)];

  // Today's reviews count in the pile, so the decision does not change as the learner works.
  const newPaused = dueAll.length + daily.reviews > limits.newPauseAbove;
  const newLeft = newPaused ? 0 : Math.max(0, limits.newCap - daily.introduced);
  const newItems = catalogue
    .filter((x) => state.items[x] === undefined)
    .slice(0, newLeft);

  return {
    due,
    backlog: dueAll.length - due.length,
    newItems,
    newPaused,
    correction: correctionItems(state, day, limits),
    forecast: forecast(state, catalogue, day),
  };
}

function forecast(
  state: ScheduleState,
  catalogue: readonly string[],
  today: number,
) {
  const counts = Array.from({ length: FORECAST_DAYS }, () => 0);
  for (const itemId of catalogue) {
    const v = state.items[itemId];
    if (!v) continue;
    const k = Math.max(0, v.due - today);
    if (k < FORECAST_DAYS) counts[k] = (counts[k] ?? 0) + 1;
  }
  return counts.map((count, k) => ({ day: today + k, count }));
}

/**
 * Items for the error correction phase: items missed today and not yet corrected, in the order of
 * the first miss, within the attempts left in the day's cap. Items beyond the cap are not lost:
 * a miss is already due tomorrow.
 */
export function correctionItems(
  state: ScheduleState,
  today: number,
  limits: Limits = STANDARD_LIMITS,
): string[] {
  checkDay(today);
  const day = effectiveDay(state, today);
  const daily = dailyFor(state, day);
  return daily.missed.slice(
    0,
    Math.max(0, limits.correctionCap - daily.corrections),
  );
}
