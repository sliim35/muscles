import assert from "node:assert/strict";
import { test } from "node:test";
import { placeCard } from "../../src/components/viewer/place.ts";

const stage = { left: 0, top: 0, right: 1024, bottom: 768 };
const base = {
  stage,
  column: 464,
  views: { left: 806, top: 560 },
  header: 78,
  longest: 92,
};

/** The card's rectangle from what placeCard says. */
function rect(i, p) {
  const natural =
    p.side === "right" ? i.x + 5.5 + p.line : i.x - 5.5 - p.line - i.w;
  const left = natural + p.shift;
  const top = i.y - i.h / 2 + p.lift;
  return { left, top, right: left + i.w, bottom: top + i.h };
}

function safe(i, p, label) {
  const r = rect(i, p);
  const g = 12 - 1e-6;
  assert.ok(
    r.left >= i.column + g,
    `${label}: clear of the column (${r.left})`,
  );
  assert.ok(
    r.right <= i.stage.right - g,
    `${label}: clear of the right edge (${r.right})`,
  );
  assert.ok(
    r.top >= Math.max(i.header, i.stage.top) + g,
    `${label}: clear of the header (${r.top})`,
  );
  assert.ok(
    r.bottom <= i.stage.bottom - g,
    `${label}: clear of the bottom (${r.bottom})`,
  );
  if (i.views && r.right > i.views.left - g)
    assert.ok(
      r.bottom <= i.views.top - g,
      `${label}: clear of the view controls`,
    );
  // The card does not cover its dot.
  const covers =
    r.left < i.x + 5.5 &&
    r.right > i.x - 5.5 &&
    r.top < i.y + 5.5 &&
    r.bottom > i.y - 5.5;
  assert.equal(covers, false, `${label}: the dot is not under the card`);
}

test("the case of the report: a 240x104 card, a dot at (744,430) on a 1024x768 stage keeps 12 px at the right", () => {
  const i = { ...base, x: 744, y: 430, w: 240, h: 104 };
  safe(i, placeCard(i), "report");
});

test("every dot of the free area, with long and short cards and zoomed positions, keeps the safe area", () => {
  for (const [w, h] of [
    [240, 104],
    [200, 70],
    [150, 60],
  ])
    for (let x = 480; x <= 1000; x += 13)
      for (let y = 90; y <= 760; y += 17) {
        const i = { ...base, x, y, w, h };
        safe(i, placeCard(i), `(${x},${y}) ${w}x${h}`);
      }
});

test("where there is room the line is as long as asked, and the card needs no slide or lift", () => {
  const i = { ...base, x: 480, y: 300, w: 200, h: 70 };
  const p = placeCard(i);
  assert.equal(p.side, "right");
  assert.equal(p.line, 92);
  assert.equal(p.shift, 0);
  assert.equal(p.lift, 0);
});

test("a lifted card is joined to its dot: the lift is reported so that the connector can be drawn", () => {
  const i = { ...base, x: 700, y: 100, w: 240, h: 104 };
  const p = placeCard(i);
  assert.ok(p.lift > 0, "lowered below the header");
  safe(i, p, "near the header");
});
