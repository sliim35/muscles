// The TA2 import must find the pinned CSV from a normal checkout and from a worktree.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { findTa2Csv } from "../lib/find-ta2.mjs";

const base = realpathSync(mkdtempSync(join(tmpdir(), "ta2-find-")));
after(() => rmSync(base, { recursive: true, force: true }));
const git = (cwd, ...args) =>
  execFileSync(
    "git",
    ["-c", "user.email=a@b.c", "-c", "user.name=t", ...args],
    { cwd, stdio: "pipe" },
  );
const REL = "vendor-models/z-anatomy/4a317a3b/TA2.csv";
const put = (root) => {
  mkdirSync(join(root, "vendor-models/z-anatomy/4a317a3b"), {
    recursive: true,
  });
  writeFileSync(join(root, REL), "x");
};

const main = join(base, "main");
mkdirSync(main);
git(main, "init", "-q", "-b", "main");
git(main, "commit", "-q", "--allow-empty", "-m", "init");
const wt = join(main, ".worktrees", "branch-a");
git(main, "worktree", "add", "-q", "-b", "a", wt);

test("an explicit path wins", () => {
  assert.equal(findTa2Csv(main, "/some/where.csv"), "/some/where.csv");
});
test("a normal checkout finds the file in its own vendor-models", () => {
  put(main);
  assert.equal(findTa2Csv(main), join(main, REL));
});
test("a worktree finds the file in the main checkout", () => {
  assert.equal(findTa2Csv(wt), join(main, REL));
});
test("a worktree prefers its own copy", () => {
  put(wt);
  assert.equal(findTa2Csv(wt), join(wt, REL));
});
test("a missing file names the places searched", () => {
  const lone = join(base, "lone");
  mkdirSync(lone);
  git(lone, "init", "-q");
  assert.throws(() => findTa2Csv(lone), /TA2\.csv not found/);
});
