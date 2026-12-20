// Where the name card stands beside its dot. One safe area: the card keeps `gap` pixels from the text column, the view
// controls, the header and the edges of the stage, however the learner has zoomed or turned the model; the line between
// dot and card gives way (it gets shorter, even to nothing, and the card slides in or lifts), and stays joined.

export interface PlaceInput {
  /** The dot, in window coordinates. */
  x: number;
  y: number;
  /** The card's size. */
  w: number;
  h: number;
  stage: { left: number; top: number; right: number; bottom: number };
  /** The right edge of the text column. */
  column: number;
  /** The view controls' top left corner, if there are any. */
  views: { left: number; top: number } | null;
  /** The bottom of the header. */
  header: number;
  gap?: number;
  /** The longest line. */
  longest: number;
}

export interface Placed {
  side: "right" | "left";
  /** The length of the horizontal line between dot and card. */
  line: number;
  /** The card slid this far along the line's direction toward the dot (the line is then nothing). */
  shift: number;
  /** The card moved up (negative) or down (positive); a vertical line along its edge joins it to the dot. */
  lift: number;
}

const HALF_DOT = 5.5;

export function placeCard(i: PlaceInput): Placed {
  const gap = i.gap ?? 12;
  const bandLeft = i.column + gap;
  const rightLimit = (v: boolean) =>
    (v && i.views ? Math.min(i.views.left, i.stage.right) : i.stage.right) -
    gap;
  // Does the card, at the dot's height, come to the view controls?
  const besideViews = !!i.views && i.y + i.h / 2 > i.views.top - gap;
  const bandRight = rightLimit(besideViews);
  const room = {
    right: bandRight - (i.x + HALF_DOT),
    left: i.x - HALF_DOT - bandLeft,
  };
  let side: "right" | "left";
  if (room.right >= i.w + i.longest) side = "right";
  else if (room.left >= i.w + i.longest) side = "left";
  else side = room.right >= room.left ? "right" : "left";
  const line = Math.max(0, Math.min(i.longest, room[side] - i.w));

  // The card's natural place, and the slide that keeps it inside the band when even a line of nothing does not fit.
  const natural =
    side === "right" ? i.x + HALF_DOT + line : i.x - HALF_DOT - line - i.w;
  const left = Math.max(bandLeft, Math.min(natural, bandRight - i.w));
  const shift = left - natural;

  // Vertical: the header and the edge below bound the card; the view controls too, where it stands over them.
  const minTop = Math.max(i.header, i.stage.top) + gap;
  const maxBottom = i.stage.bottom - gap;
  let top = i.y - i.h / 2;
  const overlapsViews = (t: number) =>
    !!i.views && left + i.w > i.views.left - gap && t + i.h > i.views.top - gap;
  if (overlapsViews(top)) top = (i.views?.top ?? 0) - gap - i.h;
  // A card slid over its own dot must not cover it: it goes above (or below) the dot.
  const coversDot = (t: number) =>
    left < i.x + HALF_DOT &&
    left + i.w > i.x - HALF_DOT &&
    t < i.y + HALF_DOT &&
    t + i.h > i.y - HALF_DOT;
  if (coversDot(top)) {
    const above = i.y - HALF_DOT - 4 - i.h;
    top = above >= minTop ? above : i.y + HALF_DOT + 4;
  }
  if (top < minTop) top = minTop;
  if (top + i.h > maxBottom) top = Math.max(minTop, maxBottom - i.h);
  const lift = top - (i.y - i.h / 2);
  return { side, line, shift, lift };
}
