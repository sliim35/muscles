import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Box3, PerspectiveCamera, Vector3 } from "three";
import {
  filesToLoad,
  manifestProblems,
  normalise,
  reviewedAreas,
  searchMuscles,
  shortLatin,
  stepMuscle,
} from "../../src/components/viewer/data.ts";
import {
  angleDelta,
  corners,
  fitDistance,
  glideShare,
} from "../../src/components/viewer/framing.ts";

const list = [
  {
    id: "a",
    names: {
      ru: "Двуглавая мышца плеча",
      en: "Biceps brachii muscle",
      la: "Musculus biceps brachii",
    },
    state: "from-model",
    coverage: "complete",
  },
  {
    id: "b",
    names: {
      ru: "Плечевая мышца",
      en: "Brachialis muscle",
      la: "Musculus brachialis",
    },
    state: "from-model",
    coverage: "complete",
  },
  {
    id: "c",
    names: {
      ru: "Суставная мышца локтя",
      en: "Articularis cubiti muscle",
      la: "Musculus articularis cubiti",
    },
    state: "missing",
    coverage: "missing",
  },
];

test("search finds a muscle by the start of a word of any of its three names, ё as е", () => {
  assert.deepEqual(
    searchMuscles(list, "двуглав").map((m) => m.id),
    ["a"],
  );
  assert.deepEqual(
    searchMuscles(list, "BRACHIALIS").map((m) => m.id),
    ["b"],
  );
  assert.deepEqual(
    searchMuscles(list, "musculus art").map((m) => m.id),
    ["c"],
  );
  assert.deepEqual(
    searchMuscles(list, "мышца плеч").map((m) => m.id),
    ["a", "b"],
  );
  assert.deepEqual(searchMuscles(list, "  ").length, 3);
  assert.deepEqual(searchMuscles(list, "xyz"), []);
  assert.equal(normalise("Ёлка"), "елка");
});

test("next and previous wrap around, and start at the ends when nothing is chosen", () => {
  assert.equal(stepMuscle(list, null, 1)?.id, "a");
  assert.equal(stepMuscle(list, null, -1)?.id, "c");
  assert.equal(stepMuscle(list, "c", 1)?.id, "a");
  assert.equal(stepMuscle(list, "a", -1)?.id, "c");
  assert.equal(stepMuscle([], "a", 1), undefined);
});

test("the short Latin name", () => {
  assert.equal(shortLatin("Musculus biceps brachii"), "m. biceps brachii");
  assert.equal(
    shortLatin("Musculi lumbricales manus"),
    "mm. lumbricales manus",
  );
  assert.equal(shortLatin("Pronator teres"), "Pronator teres");
});

test("an attachment area is shown only when it is reviewed", () => {
  const meshes = [
    { layer: "attachments", review: "unreviewed" },
    { layer: "attachments" },
    { layer: "attachments", review: "reviewed" },
    { layer: "muscles", review: "reviewed" },
  ];
  assert.deepEqual(reviewedAreas(meshes), [
    { layer: "attachments", review: "reviewed" },
  ]);
});

test("the stage downloads no attachment file, whatever its review says, and all three other layers", () => {
  const manifest = JSON.parse(
    readFileSync("public/models/manifest.json", "utf8"),
  );
  const files = filesToLoad(manifest.files);
  assert.deepEqual([...new Set(files.map((f) => f.layer))].sort(), [
    "bones",
    "context",
    "muscles",
  ]);
  assert.ok(manifest.files.some((f) => f.layer === "attachments"));
  assert.equal(files.length, manifest.files.length - 1);
});

test("the camera distance makes the longer side of a box the asked share of the stage height", () => {
  const box = new Box3(
    new Vector3(-0.05, 0, -0.02),
    new Vector3(0.05, 0.2, 0.02),
  );
  const centre = box.getCenter(new Vector3());
  const direction = new Vector3(0, 0, 1);
  const camera = new PerspectiveCamera(30, 1.6, 0.05, 12);
  const distance = fitDistance(
    corners(box),
    centre,
    direction,
    new Vector3(0, 1, 0),
    30,
    1.6,
    0.44,
  );
  camera.position.copy(centre).addScaledVector(direction, distance);
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  const ys = corners(box).map((c) => c.clone().project(camera).y);
  const share = (Math.max(...ys) - Math.min(...ys)) / 2;
  // The box's near face is nearer than its middle, so the share is a little above the aim.
  assert.ok(share >= 0.44 && share < 0.47, `share ${share}`);
});

test("angles take the short way round", () => {
  assert.ok(Math.abs(angleDelta(3.0, -3.0) - 0.2832) < 1e-3);
  assert.ok(Math.abs(angleDelta(0, Math.PI / 2) - Math.PI / 2) < 1e-9);
});

test("the view glides for the same time at 10, 30, 60 and 144 frames per second, and with uneven frames", () => {
  // What is left of a turn after `seconds` of frames of the given lengths, repeated.
  const left = (frames, seconds) => {
    let rest = 1;
    let t = 0;
    for (let i = 0; t < seconds - 1e-9; i++) {
      const dt = frames[i % frames.length];
      rest *= 1 - glideShare(dt);
      t += dt;
    }
    return rest;
  };
  const reference = left([1 / 60], 0.6);
  for (const rate of [10, 30, 60, 144])
    assert.ok(
      Math.abs(left([1 / rate], 0.6) - reference) < 2e-3,
      `${rate} frames per second`,
    );
  // Uneven frames that add up to the same time.
  assert.ok(Math.abs(left([0.01, 0.03, 0.005, 0.015], 0.6) - reference) < 2e-3);
  // A frame of no length takes nothing.
  assert.equal(glideShare(0), 0);
  assert.equal(glideShare(-1), 0);
});

test("a manifest that is empty, malformed or incomplete is a failure; the real one is not", () => {
  const real = JSON.parse(readFileSync("public/models/manifest.json", "utf8"));
  assert.deepEqual(manifestProblems(real), []);
  assert.ok(
    manifestProblems({ files: [], meshes: [], muscles: [] }).length > 0,
  );
  assert.ok(manifestProblems(null).length > 0);
  assert.ok(manifestProblems("x").length > 0);
  // One layer missing.
  const noBones = {
    ...real,
    files: real.files.filter((f) => f.layer !== "bones"),
  };
  assert.ok(manifestProblems(noBones).some((p) => p.includes("bones")));
  // A shaped muscle whose meshes are gone.
  const noMeshes = {
    ...real,
    meshes: real.meshes.filter((m) => m.layer !== "muscles"),
  };
  assert.ok(manifestProblems(noMeshes).some((p) => p.includes("has no mesh")));
  // A mesh that points to a file that is not there.
  const bad = {
    ...real,
    meshes: [{ ...real.meshes[0], file: 99 }, ...real.meshes.slice(1)],
  };
  assert.ok(manifestProblems(bad).some((p) => p.includes("malformed")));
});
