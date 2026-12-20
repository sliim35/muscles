import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { problems } from "../check-run.mjs";

const job = (name, conclusion = "success", status = "completed") => ({
  name,
  status,
  conclusion,
});
const good = () => [
  job("checks"),
  job("browser (1)"),
  job("browser (2)"),
  job("browser (3)"),
  job("verify", null, "in_progress"),
];

test("a run passes only when the checks and every browser job succeeded", () => {
  assert.deepEqual(problems(good(), 3), []);
  for (let i = 0; i < 4; i++) {
    const { name } = good()[i];
    for (const bad of ["failure", "cancelled", "skipped", "timed_out", null]) {
      const jobs = good();
      jobs[i] = job(name, bad);
      assert.deepEqual(problems(jobs, 3), [`${name}: ${bad}`]);
    }
    const running = good();
    running[i] = job(name, null, "in_progress");
    assert.deepEqual(problems(running, 3), [`${name}: in_progress`]);
    assert.deepEqual(
      problems(
        good().filter((x) => x.name !== name),
        3,
      ),
      [`${name}: 0 results instead of 1`],
    );
    assert.deepEqual(problems([...good(), job(name)], 3), [
      `${name}: 2 results instead of 1`,
    ]);
  }
  // A job that nobody expects means that the number of machines and the check no longer agree.
  assert.deepEqual(problems([...good(), job("browser (4)")], 3), [
    "browser (4): not expected",
  ]);
  assert.equal(problems([], 3).length, 4);
  for (const n of [0, 1.5, Number.NaN])
    assert.throws(() => problems(good(), n), /number of browser jobs/);
});

test("the workflow starts as many browser jobs as it shares the tests by, and as the check expects", () => {
  const yml = readFileSync(
    new URL("../../.github/workflows/verify.yml", import.meta.url),
    "utf8",
  );
  const shards = yml
    .match(/shard: \[([\d, ]+)\]/)?.[1]
    .split(",")
    .map(Number);
  assert.ok(shards && shards.length > 1);
  assert.deepEqual(
    shards,
    shards.map((_, i) => i + 1),
  );
  assert.equal(
    Number(yml.match(/--shard=\$\{\{ matrix\.shard \}\}\/(\d+)/)?.[1]),
    shards.length,
  );
  assert.equal(
    Number(yml.match(/node scripts\/check-run\.mjs (\d+)/)?.[1]),
    shards.length,
  );
});
