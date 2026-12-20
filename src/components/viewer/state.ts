// The rules of what the learner has chosen, in one pure function. Buttons and keys both call it, so a key can never
// do what its button would not. State and an action go in, the next state and what to say come out.
import type { ViewName } from "./stage";

export interface UiState {
  /** The chosen muscle (any muscle of the list, with or without a shape), or null for the whole region. */
  current: string | null;
  /** Muscles the learner hid. */
  hidden: readonly string[];
  /** Only the chosen muscle is shown. */
  isolate: boolean;
  /** The named side the camera is on or going to, or null after a free turn. */
  view: ViewName | null;
}

export type Action =
  | { type: "select"; id: string }
  | { type: "region" }
  | { type: "hide"; shaped: string | null }
  | { type: "isolate"; shaped: string | null }
  | { type: "showAll" }
  | { type: "view"; view: ViewName }
  | { type: "freeTurn" }
  | { type: "seen"; view: ViewName };

/** What the screen reader is told: a key of the locale and its numbers or names. */
export type Say =
  | { key: "selected" | "noShape"; id: string }
  | { key: "hidden" | "shown"; id: string }
  | { key: "isolated" | "region" | "all" }
  | { key: "someHidden"; n: number }
  | { key: "view"; view: ViewName }
  | null;

export const initial: UiState = {
  current: null,
  hidden: [],
  isolate: false,
  view: "front",
};

const without = (list: readonly string[], id: string) =>
  list.filter((x) => x !== id);

/** The next state, and what to say. `isShaped` tells whether a muscle of the list has a 3D shape. */
export function reduce(
  state: UiState,
  action: Action,
  isShaped: (id: string) => boolean,
): { state: UiState; say: Say } {
  switch (action.type) {
    case "select": {
      // A muscle chosen on purpose is shown, even if it was hidden before.
      // Isolation belongs to a muscle with a shape: choosing one without ends it, and what was hidden stays hidden.
      const next = {
        ...state,
        current: action.id,
        hidden: without(state.hidden, action.id),
        isolate: isShaped(action.id) ? state.isolate : false,
      };
      return {
        state: next,
        say: {
          key: isShaped(action.id) ? "selected" : "noShape",
          id: action.id,
        },
      };
    }
    case "region":
      // Back to the whole region ends isolation; what was hidden stays hidden.
      return {
        state: { ...state, current: null, isolate: false },
        say: { key: "region" },
      };
    case "hide": {
      const id = action.shaped;
      if (!id) return { state, say: null };
      if (state.hidden.includes(id))
        return {
          state: { ...state, hidden: without(state.hidden, id) },
          say: { key: "shown", id },
        };
      // Hiding while isolated leaves isolation first, so that something is always on the stage.
      return {
        state: { ...state, isolate: false, hidden: [...state.hidden, id] },
        say: { key: "hidden", id },
      };
    }
    case "isolate": {
      const id = action.shaped;
      if (!id) return { state, say: null };
      if (state.isolate) {
        const left = state.hidden.length;
        return {
          state: { ...state, isolate: false },
          say: left > 0 ? { key: "someHidden", n: left } : { key: "all" },
        };
      }
      return {
        state: { ...state, isolate: true, hidden: without(state.hidden, id) },
        say: { key: "isolated" },
      };
    }
    case "showAll":
      return {
        state: { ...state, hidden: [], isolate: false },
        say: { key: "all" },
      };
    case "view":
      return {
        state: { ...state, view: action.view },
        say: { key: "view", view: action.view },
      };
    case "freeTurn":
      return { state: { ...state, view: null }, say: null };
    case "seen":
      // The stage chose a side for a muscle (the one that shows most of it).
      return { state: { ...state, view: action.view }, say: null };
  }
}

/**
 * Whether a muscle is on the stage. The reducer's tests and the stage both use this one function: `selected` is the
 * chosen muscle that has a shape (null when there is none).
 */
export function isShown(
  id: string,
  v: { selected: string | null; hidden: ReadonlySet<string>; isolate: boolean },
): boolean {
  if (v.hidden.has(id)) return false;
  return !(v.isolate && v.selected !== null && id !== v.selected);
}

/** Muscles that are on the stage, given the list of shaped muscles. */
export function visibleIds(state: UiState, shapedIds: readonly string[]) {
  const v = {
    selected:
      state.current !== null && shapedIds.includes(state.current)
        ? state.current
        : null,
    hidden: new Set(state.hidden),
    isolate: state.isolate,
  };
  return shapedIds.filter((id) => isShown(id, v));
}
