import assert from "node:assert/strict";
import { test } from "node:test";
import {
  depthOf,
  inFrustum,
  insideMask,
  isClick,
} from "../../src/components/viewer/pick.ts";

const press = { button: 0, far: 0, ms: 100 };

test("a primary press that stays put is a click", () => {
  assert.equal(isClick(press), true);
});

test("a secondary or middle button is not a click", () => {
  assert.equal(isClick({ ...press, button: 2 }), false);
  assert.equal(isClick({ ...press, button: 1 }), false);
});

test("a drag that comes back to its start is not a click: the largest distance counts", () => {
  assert.equal(isClick({ ...press, far: 40 }), false);
  assert.equal(isClick({ ...press, far: 6 }), true);
  assert.equal(isClick({ ...press, far: 6.5 }), false);
});

test("a press held for long is not a click", () => {
  assert.equal(isClick({ ...press, ms: 900 }), false);
});

test("the faded edges of the mask pick nothing, the middle does", () => {
  assert.equal(insideMask(100, 100, 500), false);
  assert.equal(insideMask(105, 100, 500), false);
  assert.equal(insideMask(300, 100, 500), true);
  assert.equal(insideMask(498, 100, 500), false);
  // Without a mask (the numbers are not there) everything is inside.
  assert.equal(insideMask(5, Number.NaN, Number.NaN), true);
});

test("the near plane is judged by depth along the camera's direction, also off the middle of the picture", () => {
  // A camera at the origin looking down -z: the view matrix is the identity.
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  // Far to the side the ray is long, but the depth is only 0.049: it is outside the picture.
  const side = { x: 0.2, y: 0.1, z: -0.049 };
  assert.ok(Math.hypot(side.x, side.y, side.z) > 0.05);
  assert.ok(Math.abs(depthOf(side, identity) - 0.049) < 1e-12);
  const hits = [
    { depth: depthOf(side, identity), id: "clipped, nearer along the ray" },
    { depth: depthOf({ x: 0.2, y: 0.1, z: -0.12 }, identity), id: "visible" },
    { depth: depthOf({ x: 0, y: 0, z: -30 }, identity), id: "too far" },
  ];
  assert.deepEqual(
    inFrustum(hits, 0.05, 12).map((h) => h.id),
    ["visible"],
  );
  // A camera that stands elsewhere: translated by +2 in z, so the depth is z-distance from it.
  const moved = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -2, 1];
  assert.ok(Math.abs(depthOf({ x: 0, y: 0, z: 0 }, moved) - 2) < 1e-12);
});
