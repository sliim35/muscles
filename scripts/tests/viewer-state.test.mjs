import assert from "node:assert/strict";
import { test } from "node:test";
import {
  initial,
  reduce,
  visibleIds,
} from "../../src/components/viewer/state.ts";

const shaped = new Set(["a", "b", "c"]);
const isShaped = (id) => shaped.has(id);
const run = (state, ...actions) =>
  actions.reduce((s, a) => reduce(s, a, isShaped).state, state);
const ids = ["a", "b", "c"];

test("choosing a hidden muscle shows it", () => {
  const s = run(
    initial,
    { type: "select", id: "a" },
    { type: "hide", shaped: "a" },
    { type: "select", id: "a" },
  );
  assert.deepEqual(s.hidden, []);
});

test("H while isolated leaves isolation and hides the muscle, so something stays on the stage", () => {
  const s = run(
    initial,
    { type: "select", id: "a" },
    { type: "isolate", shaped: "a" },
    { type: "hide", shaped: "a" },
  );
  assert.equal(s.isolate, false);
  assert.deepEqual(visibleIds(s, ids), ["b", "c"]);
});

test("Escape ends isolation, keeps what was hidden hidden, and a later choice does not isolate again", () => {
  let s = run(
    initial,
    { type: "select", id: "a" },
    { type: "hide", shaped: "a" },
    { type: "select", id: "b" },
    { type: "isolate", shaped: "b" },
    { type: "region" },
  );
  assert.equal(s.isolate, false);
  assert.deepEqual(s.hidden, ["a"]);
  s = run(s, { type: "select", id: "c" });
  assert.deepEqual(visibleIds(s, ids), ["b", "c"]);
});

test("leaving isolation says what is really visible", () => {
  const s0 = run(
    initial,
    { type: "select", id: "a" },
    { type: "hide", shaped: "a" },
    { type: "select", id: "b" },
    { type: "isolate", shaped: "b" },
  );
  const left = reduce(s0, { type: "isolate", shaped: "b" }, isShaped);
  assert.deepEqual(left.say, { key: "someHidden", n: 1 });
  const clean = run(
    initial,
    { type: "select", id: "b" },
    { type: "isolate", shaped: "b" },
  );
  assert.deepEqual(
    reduce(clean, { type: "isolate", shaped: "b" }, isShaped).say,
    { key: "all" },
  );
});

test("show all clears hiding and isolation", () => {
  const s = run(
    initial,
    { type: "select", id: "a" },
    { type: "hide", shaped: "a" },
    { type: "showAll" },
  );
  assert.deepEqual(visibleIds(s, ids), ids);
});

test("a muscle without a shape is announced as such and cannot be hidden or isolated", () => {
  const r = reduce(initial, { type: "select", id: "x" }, isShaped);
  assert.deepEqual(r.say, { key: "noShape", id: "x" });
  assert.equal(
    reduce(r.state, { type: "hide", shaped: null }, isShaped).say,
    null,
  );
  assert.equal(
    reduce(r.state, { type: "isolate", shaped: null }, isShaped).say,
    null,
  );
});

test("a named view is cleared only by a free turn, not by choosing a muscle or Escape", () => {
  let s = run(
    initial,
    { type: "view", view: "back" },
    { type: "select", id: "a" },
    { type: "region" },
  );
  assert.equal(s.view, "back");
  s = run(s, { type: "freeTurn" });
  assert.equal(s.view, null);
});
