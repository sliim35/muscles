import {
  CORRECTION_CAP,
  FORECAST_DAYS,
  NEW_CAP,
  NEW_PAUSE_ABOVE,
  REVIEW_CAP,
} from "./constants.ts";
import { checkDay } from "./day.ts";
import type { Grade, ScheduleState } from "./review.ts";

export interface Session {
  /** Due items to review today, most forgotten first. At most REVIEW_CAP. */
  due: string[];
  /** Due items that did not fit today. They stay due and are not changed. */
  backlog: number;
  /** Unseen items in catalogue order. Empty while new material is paused. */
  newItems: string[];
  newPaused: boolean;
  /** Items due on each of the next days. Overdue items count on the first day. */
  forecast: Array<{ day: number; count: number }>;
}

/** Decides what to ask on `today`. `catalogue` lists every item that exists, in teaching order. */
export function buildSession(input: {
  state: ScheduleState;
  catalogue: readonly string[];
  today: number;
}): Session {
  const { state, today } = input;
  checkDay(today);
  const catalogue = [...new Set(input.catalogue)];
  const overdue = (itemId: string) => {
    const v = state.items[itemId];
    return v ? (today - v.due) / v.interval : 0;
  };
  const dueItems = catalogue
    .filter((itemId) => {
      const v = state.items[itemId];
      return v !== undefined && v.due <= today;
    })
    .sort((a, b) => {
      const x = state.items[a];
      const y = state.items[b];
      if (!x || !y) return 0;
      return (
        overdue(b) - overdue(a) || x.due - y.due || (a < b ? -1 : a > b ? 1 : 0)
      );
    });
  const newPaused = dueItems.length > NEW_PAUSE_ABOVE;
  const newItems = newPaused
    ? []
    : catalogue
        .filter((itemId) => state.items[itemId] === undefined)
        .slice(0, NEW_CAP);
  return {
    due: dueItems.slice(0, REVIEW_CAP),
    backlog: Math.max(0, dueItems.length - REVIEW_CAP),
    newItems,
    newPaused,
    forecast: forecast(state, catalogue, today),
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
 * Items for the error correction phase: each item whose latest answer in this session was
 * wrong or "I don't know", once, in the order first missed, at most CORRECTION_CAP.
 */
export function correctionItems(
  answers: ReadonlyArray<{ id: string; grade: Grade }>,
): string[] {
  const latest = new Map<string, Grade>();
  for (const a of answers) latest.set(a.id, a.grade);
  const missed: string[] = [];
  for (const [itemId, grade] of latest)
    if (grade === "wrong" || grade === "unknown") missed.push(itemId);
  return missed.slice(0, CORRECTION_CAP);
}
