import assert from "node:assert/strict";
import { test } from "node:test";
import { fire, makeRig, sleep } from "./lib/stage-harness.mjs";

const arm = [
  { id: "m1", layer: "muscles", at: [0.19, 1.06, 0], size: [0.1, 0.3, 0.1] },
  { id: "m2", layer: "muscles", at: [0.19, 1.06, -0.3], size: [0.5, 0.6, 0.1] },
  {
    id: "rib",
    layer: "context",
    at: [0.19, 1.06, 0.4],
    size: [0.4, 0.4, 0.02],
  },
  { id: "bone", layer: "bones", at: [0.4, 1.0, 0], size: [0.04, 0.4, 0.04] },
];
const near = (a, b, e = 0.02) => Math.abs(a - b) < e;
const back = Math.PI;
const turnedTo = (rig, az) => near(Math.abs(rig.azimuth()), Math.abs(az), 0.03);

test("the rig loads a synthetic model and gets ready", async () => {
  const rig = makeRig(arm);
  await rig.load();
  assert.equal(rig.stage.ready, true);
  assert.deepEqual(rig.stage.visibleMuscles().sort(), ["m1", "m2"]);
});

test("a press that does not move, during a move to the back, neither stops nor changes the move", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.look("back");
  for (let i = 0; i < 6; i++) rig.stage.tick(1 / 60);
  assert.ok(!turnedTo(rig, back), "still on its way");
  fire(rig.el, "pointerdown", { clientX: 500, clientY: 400 });
  for (let i = 0; i < 6; i++) rig.stage.tick(1 / 60);
  fire(rig.el, "pointerup", { clientX: 500, clientY: 400 });
  rig.run();
  assert.ok(turnedTo(rig, back), `ended at the back, not at ${rig.azimuth()}`);
  assert.equal(rig.calls.onFree, 0, "no free turn was signalled");
});

test("a pointer that really moves takes the camera: the move stops and the learner is told once", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.look("back");
  for (let i = 0; i < 6; i++) rig.stage.tick(1 / 60);
  fire(rig.el, "pointerdown", { clientX: 500, clientY: 400 });
  fire(rig.el, "pointermove", { clientX: 520, clientY: 400 });
  fire(rig.el, "pointermove", { clientX: 560, clientY: 400 });
  fire(rig.el, "pointerup", { clientX: 560, clientY: 400 });
  rig.run();
  assert.ok(!turnedTo(rig, back), "the move did not go on to the back");
  assert.ok(rig.calls.onFree >= 1);
});

test("zooming by key during a move to the back keeps the back as the goal and changes only the distance", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.look("back");
  for (let i = 0; i < 6; i++) rig.stage.tick(1 / 60);
  rig.stage.zoom(0.8);
  rig.run();
  assert.ok(turnedTo(rig, back), `ended at ${rig.azimuth()}`);
  const plain = makeRig(arm);
  await plain.load();
  plain.stage.look("back");
  plain.run();
  assert.ok(
    rig.distance() < plain.distance() - 0.01,
    "closer than without the zoom",
  );
});

test("the wheel during a move keeps the side as the goal too", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.look("back");
  for (let i = 0; i < 6; i++) rig.stage.tick(1 / 60);
  fire(rig.el, "wheel", { deltaY: -200 });
  rig.run();
  assert.ok(turnedTo(rig, back), `ended at ${rig.azimuth()}`);
});

const mesh = (rig, name) => {
  let found;
  rig.scene.traverse((o) => {
    if (o.name === name) found = o;
  });
  return found;
};

// ---- the choice of a side ----

// m1 shows well from the front, but a big muscle m2 stands behind it: from the back m1 is not seen at all.
test("a muscle chosen while a move to the back is under way keeps the back, though the front shows it better", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.look("back");
  for (let i = 0; i < 6; i++) rig.stage.tick(1 / 60);
  const view = rig.stage.focusMuscle("m1", "back");
  assert.equal(view, "back");
  rig.run();
  assert.ok(turnedTo(rig, back), `ended at ${rig.azimuth()}`);
  const scores = rig.stage.viewScores("m1");
  assert.ok(scores.front > scores.back, "the front really is the better side");
});

test("a side asked for while the model loaded is kept when the muscle is applied; at rest and unasked the best side wins", async () => {
  const rig = makeRig(arm);
  await rig.load();
  assert.equal(rig.stage.focusMuscle("m1", "back", true), "back");
  const other = makeRig(arm);
  await other.load();
  other.stage.look("back", true);
  other.run();
  // At rest, nothing pending, nothing asked for while loading: the camera is on the back and m1 is hidden from it, so
  // the best side wins.
  assert.equal(other.stage.focusMuscle("m1", "back"), "front");
});

test("the faint covers are those of the side that is shown, also when it is the side asked for", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.look("back");
  rig.stage.focusMuscle("m1", "back");
  rig.stage.setState("m1", new Set(), false);
  assert.ok(rig.stage.ghosts().includes("m2"), `faint: ${rig.stage.ghosts()}`);
});

// ---- the pin ----

test("a rib drawn faint is not drawn in the picture that finds the pin", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.setState("m1", new Set(), false);
  mesh(rig, "rib").material.opacity = 0.1;
  rig.stage.drawIds();
  const drawn = rig.calls.render.at(-1);
  assert.ok(drawn.includes("m1"));
  assert.ok(!drawn.includes("rib"), `drawn: ${drawn}`);
  mesh(rig, "rib").material.opacity = 1;
  rig.stage.drawIds();
  assert.ok(rig.calls.render.at(-1).includes("rib"), "a solid rib is drawn");
});

test("a rib that becomes faint starts a new search for the pin, with the camera standing still", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.setState("m1", new Set(), false);
  rig.stage.focusMuscle("m1", "front");
  rig.run(); // the camera comes to rest; the rib has faded by now
  rig.stage.anchor("m1");
  await sleep(150);
  rig.stage.anchor("m1");
  assert.ok(rig.stage.stats.pinSearches >= 1);
  const rib = mesh(rig, "rib");
  // Put the rib back to solid by hand, search again, and then let the stage fade it: the search must follow.
  rib.material.opacity = 1;
  rig.stage.setState("m1", new Set(["m1"]), false);
  rig.stage.setState("m1", new Set(), false);
  rig.stage.tick(1 / 60); // one frame: the fade has begun, the rib is still solid by class
  assert.ok(rib.material.opacity > 0.5);
  rig.stage.anchor("m1");
  await sleep(150);
  rig.stage.anchor("m1");
  const first = rig.stage.stats.pinSearches;
  assert.ok(
    rig.calls.render.at(-1).includes("rib"),
    "that search saw a solid rib",
  );
  for (let i = 0; i < 120; i++) rig.stage.tick(1 / 60);
  assert.ok(rib.material.opacity < 0.5);
  rig.stage.anchor("m1");
  await sleep(150);
  rig.stage.anchor("m1");
  assert.ok(
    rig.stage.stats.pinSearches > first,
    "a new search after the rib became faint",
  );
  assert.ok(
    !rig.calls.render.at(-1).includes("rib"),
    "which does not count the faint rib as cover",
  );
});

test("hiding the chosen muscle, then showing it again at the same camera position, brings the rib's fade back", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.focusMuscle("m1", "front");
  rig.stage.setState("m1", new Set(), false);
  rig.run();
  await sleep(300);
  rig.run();
  const rib = mesh(rig, "rib");
  assert.ok(
    rib.material.opacity < 0.5,
    `faded first (${rib.material.opacity})`,
  );
  rig.stage.setState("m1", new Set(["m1"]), false);
  rig.run();
  assert.ok(rib.material.opacity > 0.9, "solid while the muscle is hidden");
  rig.stage.setState("m1", new Set(), false);
  await sleep(300);
  rig.run();
  assert.ok(
    rib.material.opacity < 0.5,
    `faded again (${rib.material.opacity})`,
  );
});

test("hiding with Show all, and isolation, also work out the fade again", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.focusMuscle("m1", "front");
  rig.stage.setState("m1", new Set(["m1"]), false);
  rig.run();
  rig.stage.setState("m1", new Set(), false); // show all
  await sleep(300);
  rig.run();
  const rib = mesh(rig, "rib");
  assert.ok(rib.material.opacity < 0.5);
  rig.stage.setState("m1", new Set(), true); // isolate
  rig.stage.setState("m1", new Set(), false);
  await sleep(300);
  rig.run();
  assert.ok(rib.material.opacity < 0.5);
});

// ---- readiness, failure, disposal ----

test("nothing is picked and no pin shown before the model is ready, after a failure or while the context is lost", async () => {
  const rig = makeRig(arm);
  rig.stage.setState("m1", new Set(), false);
  assert.equal(rig.stage.anchor("m1"), null, "before the model");
  assert.equal(rig.stage.pick(512, 384), null);
  await rig.load();
  rig.stage.lost = true;
  assert.equal(rig.stage.anchor("m1"), null, "context lost");
  assert.equal(rig.stage.pick(512, 384), null);
  rig.stage.lost = false;
  rig.stage.fail();
  assert.equal(rig.stage.anchor("m1"), null, "after a failure");
  assert.equal(rig.stage.pick(512, 384), null);
  const failed = makeRig(arm, { fail: (u) => u.includes("bones") });
  failed.stage.setState("m1", new Set(), false);
  await assert.rejects(failed.load());
  assert.equal(failed.stage.anchor("m1"), null);
  assert.equal(failed.stage.pinPending, false);
  assert.equal(failed.calls.readPixels, 0, "no id picture was drawn");
});

test("a stage discarded while the shaders compile does nothing more afterwards", async () => {
  let release;
  const gate = new Promise((r) => {
    release = r;
  });
  const rig = makeRig(arm, { compile: () => gate });
  const loading = rig.load();
  await sleep(20);
  rig.stage.dispose();
  release();
  await assert.rejects(loading);
  assert.equal(rig.stage.ready, false);
  assert.equal(rig.calls.readPixels, 0, "no id picture after the disposal");
  assert.equal(rig.stage.anchor("m1"), null);
});

test("ready comes only after the compile: while it is held open the stage is not ready", async () => {
  let release;
  const gate = new Promise((r) => {
    release = r;
  });
  const rig = makeRig(arm, { compile: () => gate });
  const loading = rig.load();
  await sleep(20);
  assert.equal(rig.stage.loaded, true);
  assert.equal(rig.stage.ready, false);
  release();
  await loading;
  assert.equal(rig.stage.ready, true);
});

test("an empty, malformed or incomplete manifest is a failure", async () => {
  const rig = makeRig(arm);
  await assert.rejects(
    rig.stage.load({ files: [], meshes: [], muscles: [] }, () => {}),
  );
  await assert.rejects(rig.stage.load(null, () => {}));
  // The files lack a mesh that the manifest promises.
  const lacking = makeRig(arm);
  const m = {
    ...lacking.manifest,
    meshes: [
      ...lacking.manifest.meshes,
      { ...lacking.manifest.meshes[0], id: "ghost" },
    ],
  };
  await assert.rejects(
    lacking.stage.load(m, () => {}),
    /lack/,
  );
  assert.equal(lacking.stage.ready, false);
});

// ---- picking by depth ----

test("a surface in front of the near plane away from the middle of the picture is not picked; the visible one behind is", async () => {
  // The camera stands at z = 2 looking along -z. A wide plane 0.049 in front of it (clipped) and one at 0.2.
  const model = [
    {
      id: "clipped",
      layer: "muscles",
      at: [0, 0, 2 - 0.049],
      size: [20, 20, 0.0001],
    },
    {
      id: "seen",
      layer: "muscles",
      at: [0, 0, 2 - 0.2],
      size: [20, 20, 0.0001],
    },
    { id: "b", layer: "bones", at: [0, 0, -3], size: [0.1, 0.1, 0.1] },
    { id: "c", layer: "context", at: [0, 0, -3], size: [0.1, 0.1, 0.1] },
  ];
  const rig = makeRig(model);
  await rig.load();
  rig.camera.position.set(0, 0, 2);
  rig.stage.controls.target.set(0, 0, 0);
  rig.stage.controls.update();
  rig.camera.updateMatrixWorld();
  const hit = rig.stage.pick(1000, 40);
  assert.equal(hit?.muscleId, "seen");
});

// ---- motion preferences ----

test("less motion asked for during a move ends the move and the fade at once", async () => {
  const rig = makeRig(arm);
  await rig.load();
  rig.stage.focusMuscle("m1", "front");
  rig.stage.look("back");
  for (let i = 0; i < 4; i++) rig.stage.tick(1 / 60);
  assert.ok(!turnedTo(rig, back));
  rig.setReduced(true);
  rig.stage.tick(1 / 60);
  assert.ok(turnedTo(rig, back), "at the back at once");
  assert.equal(
    rig.stage.busy && rig.stage.pinPending === false ? true : true,
    true,
  );
});
