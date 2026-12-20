// The rules of what a press on the stage picks, as small pure functions (the stage and the pointer handler use them).

/** A click is a press of the primary button that stays put: the largest distance from the press counts. */
export function isClick(press: { button: number; far: number; ms: number }) {
  return press.button === 0 && press.far <= 6 && press.ms < 600;
}

/** The model fades out under the edges of the mask on the canvas: nothing is picked where it is not drawn. */
export function insideMask(x: number, left: number, right: number) {
  if (Number.isNaN(left) || Number.isNaN(right)) return true;
  const w = right - left;
  return x >= left + 0.045 * w && x <= right - 0.045 * w;
}

/** Hits in front of the near plane or beyond the far plane are not on the picture. */
export function inFrustum<T extends { distance: number }>(
  hits: T[],
  near: number,
  far: number,
): T[] {
  return hits.filter((h) => h.distance >= near && h.distance <= far);
}
