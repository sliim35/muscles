import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, test } from "node:test";

const root = mkdtempSync(join(tmpdir(), "agents-sync-test-"));
after(() => rmSync(root, { recursive: true, force: true }));
const script = resolve("scripts/agents-sync.mjs");
const sync = (cwd, ...args) =>
  spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" })
    .status;

function project() {
  const dir = mkdtempSync(join(root, "project-"));
  cpSync("agents", join(dir, "agents"), { recursive: true });
  mkdirSync(join(dir, ".agents/skills/demo"), { recursive: true });
  writeFileSync(join(dir, ".agents/skills/demo/SKILL.md"), "demo");
  mkdirSync(join(dir, ".claude/skills"), { recursive: true });
  symlinkSync("../../.agents/skills/demo", join(dir, ".claude/skills/demo"));
  assert.equal(sync(dir), 0);
  assert.equal(sync(dir, "--check"), 0);
  return dir;
}

const drift = {
  "an edited generated file": (d) =>
    appendFileSync(join(d, ".codex/agents/captain.toml"), "# edit"),
  "an edited role": (d) =>
    appendFileSync(join(d, "agents/roles/captain.md"), "More."),
  "a missing generated file": (d) =>
    rmSync(join(d, ".cursor/agents/captain.md")),
  "a leftover generated file": (d) =>
    writeFileSync(join(d, ".claude/agents/ghost.md"), "x"),
  "an unlisted role": (d) =>
    writeFileSync(join(d, "agents/roles/toString.md"), "x"),
  "a role without its extension": (d) =>
    writeFileSync(join(d, "agents/roles/captain"), "x"),
  "a skill without a link": (d) => rmSync(join(d, ".claude/skills/demo")),
  "a link without a skill": (d) =>
    renameSync(
      join(d, ".agents/skills/demo"),
      join(d, ".agents/skills/renamed"),
    ),
  "a CLAUDE.md": (d) => writeFileSync(join(d, "CLAUDE.md"), "x"),
};
for (const [name, change] of Object.entries(drift)) {
  test(`the check fails on ${name}`, () => {
    const dir = project();
    change(dir);
    assert.equal(sync(dir, "--check"), 1);
  });
}
