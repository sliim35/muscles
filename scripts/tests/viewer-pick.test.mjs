import assert from "node:assert/strict";
import { test } from "node:test";
import {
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

test("a surface in front of the near plane or beyond the far plane is not picked", () => {
  const hits = [
    { distance: 0.02, id: "too close" },
    { distance: 1.4, id: "visible" },
    { distance: 30, id: "too far" },
  ];
  assert.deepEqual(
    inFrustum(hits, 0.05, 12).map((h) => h.id),
    ["visible"],
  );
});
