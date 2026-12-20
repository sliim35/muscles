import { type Camera, MathUtils, Vector3 } from "three";

/** Frame-rate independent easing: the same path at 30 and at 144 frames per second. */
export function damp(
  current: number,
  goal: number,
  lambda: number,
  dt: number,
): number {
  return MathUtils.damp(current, goal, lambda, Math.min(dt, 0.1));
}

/**
 * The share of a turn that the view still has to make which one frame of `dt` seconds takes, after the learner lets go.
 * OrbitControls takes a fixed share per frame, so the glide would last six times longer at 10 frames per second.
 */
export function glideShare(dt: number): number {
  // A frame of no length takes nothing; the share follows the elapsed time at any rate, 10 to 144 frames a second.
  return dt <= 0 ? 0 : 1 - (1 - 0.09) ** (dt * 60);
}

/** The shortest signed way from angle a to angle b. */
export function angleDelta(a: number, b: number): number {
  const d = (b - a) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
}

/**
 * How far the camera must stand from `centre` so that the longer side of `points` (the corners of a box, or the
 * vertices of a muscle) on the screen is `fill` of the stage height, and they are not wider than `maxWidth` of the
 * stage width.
 * `direction` points from the target to the camera, `up` is the screen's up.
 */
export function fitDistance(
  points: Iterable<Vector3>,
  centre: Vector3,
  direction: Vector3,
  up: Vector3,
  fovDeg: number,
  aspect: number,
  fill: number,
  maxWidth = 0.9,
): number {
  const back = direction.clone().normalize();
  const right = new Vector3().crossVectors(up, back).normalize();
  const upv = new Vector3().crossVectors(back, right).normalize();
  let halfW = 0;
  let halfH = 0;
  let near = 0;
  for (const point of points) {
    const p = point.clone().sub(centre);
    halfW = Math.max(halfW, Math.abs(p.dot(right)));
    halfH = Math.max(halfH, Math.abs(p.dot(upv)));
    near = Math.max(near, p.dot(back));
  }
  const tan = Math.tan(MathUtils.degToRad(fovDeg) / 2);
  // On the screen a half side `h` is `h / (distance * tan)` of the stage height, and `h / (distance * tan * aspect)`
  // of its width.
  const longer = Math.max(halfH, halfW);
  const byFill = longer / (fill * tan);
  const byWidth = halfW / (maxWidth * tan * aspect);
  return Math.max(byFill, byWidth) + near;
}

/** The eight corners of a box. */
export function corners(box: { min: Vector3; max: Vector3 }): Vector3[] {
  const out: Vector3[] = [];
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) out.push(new Vector3(x, y, z));
  return out;
}

/** Where a world point lands on the stage, in pixels from its top left corner, and whether it is in front. */
export function toStage(
  point: Vector3,
  camera: Camera,
  width: number,
  height: number,
): { x: number; y: number; front: boolean } {
  const p = point.clone().project(camera);
  return {
    x: ((p.x + 1) / 2) * width,
    y: ((1 - p.y) / 2) * height,
    front: p.z < 1,
  };
}
