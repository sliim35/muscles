import {
  checkLimits,
  FORECAST_DAYS,
  type Limits,
  STANDARD_LIMITS,
  URGENCY_DAYS,
} from "./constants.ts";
import { checkDay } from "./day.ts";
import { recallChance } from "./fsrs.ts";
import { checkItemId } from "./ids.ts";
import {
  correctionQueue,
  dailyFor,
  doneOn,
  effectiveDay,
  type ScheduleState,
} from "./review.ts";

export interface Session {
  /**
   * The schedule day this plan belongs to. Pass it as `today` to `review` and `correct` for
   * every answer to this plan. When the clock has moved to a later day, stop asking from this
   * plan and build a new one: the answers already given stay recorded on this day.
   */
  day: number;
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

function checkCatalogue(catalogue: readonly string[]): string[] {
  for (const itemId of catalogue) checkItemId(itemId);
  return [...new Set(catalogue)];
}

/**
 * Decides what to ask on `today`. `catalogue` lists every item that exists, in teaching order.
 * What was already done today is counted from the items in the state and taken off the day's
 * limits, so opening the app again never gives a second helping, and finishing a session in
 * pieces gives the same items as finishing it at once.
 *
 * Order of the reviews: by `due - URGENCY_DAYS * (1 - chance)`, where `chance` is the library's
 * chance to recall the item today. That is the longest waiting first, with the items least likely
 * to be remembered moved up by at most 14 days. The key belongs to the item alone, so the order
 * of the items still waiting does not change when others are answered. Ties: due day, then ID.
 *
 * Waiting bound, while the learner finishes each day's reviews and the catalogue stays the same:
 * an item due on day `d` is offered by day `max(today, d + URGENCY_DAYS) + ceil((n - 1) / reviewCap)`,
 * `n` being the number of items. After day `d + URGENCY_DAYS` no item that is answered can come
 * back ahead of it, so the items ahead of it can only be served, and `reviewCap` of them go each day.
 * Being offered is not being answered, and "due" is not "offered": a miss is due tomorrow, and is
 * offered tomorrow only if older items leave room.
 */
export function buildSession(input: {
  state: ScheduleState;
  catalogue: readonly string[];
  today: number;
  limits?: Limits;
}): Session {
  const { state } = input;
  const limits = input.limits === undefined ? STANDARD_LIMITS : input.limits;
  checkLimits(limits);
  checkDay(input.today);
  const catalogue = checkCatalogue(input.catalogue);
  const day = effectiveDay(state, input.today);
  const done = doneOn(state, day);

  const dueAll = catalogue.filter((x) => {
    const v = state.items[x];
    return v !== undefined && v.due <= day;
  });
  const key = new Map<string, number>();
  for (const x of dueAll) {
    const v = state.items[x];
    if (v)
      key.set(x, v.due - URGENCY_DAYS * (1 - recallChance(v, day - v.last)));
  }
  const left = Math.max(0, limits.reviewCap - done.reviews);
  const due = [...dueAll]
    .sort(
      (a, b) =>
        (key.get(a) ?? 0) - (key.get(b) ?? 0) ||
        (state.items[a]?.due ?? 0) - (state.items[b]?.due ?? 0) ||
        byId(a, b),
    )
    .slice(0, left);

  // Today's reviews count in the pile, so the decision does not change as the learner works.
  const newPaused = dueAll.length + done.reviews > limits.newPauseAbove;
  const newLeft = newPaused ? 0 : Math.max(0, limits.newCap - done.introduced);
  const newItems = catalogue
    .filter((x) => state.items[x] === undefined)
    .slice(0, newLeft);

  return {
    day,
    due,
    backlog: dueAll.length - due.length,
    newItems,
    newPaused,
    correction: correctionItems(state, day, catalogue, limits),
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
 * Items for the error correction phase: items of the catalogue missed today and not yet
 * corrected, within the attempts left in the day's cap. At first the list is in the order of the first miss,
 * started at a place that follows from the day number and varies over time (see
 * `correctionQueue`), so that no item is left out every day. After the first attempt it is the
 * stored queue. Items
 * that no catalogue lists take no place. Items beyond the cap are not lost: a miss is already due
 * tomorrow.
 */
export function correctionItems(
  state: ScheduleState,
  today: number,
  catalogue: readonly string[],
  limits: Limits = STANDARD_LIMITS,
): string[] {
  checkLimits(limits);
  checkDay(today);
  const current = new Set(checkCatalogue(catalogue));
  const day = effectiveDay(state, today);
  const daily = dailyFor(state, day);
  return correctionQueue(daily)
    .filter((x) => current.has(x))
    .slice(0, Math.max(0, limits.correctionCap - daily.corrections));
}
