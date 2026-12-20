// A fake `codex` and `claude` stand in for the real tools, so these tests cost nothing.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "agent-check-test-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const fake = `#!/usr/bin/env node
const { writeFileSync, readFileSync } = require("node:fs");
const { spawn } = require("node:child_process");
const { FAKE_ANSWER, FAKE_EXIT, FAKE_MODE, FAKE_ARGS } = process.env;
const args = process.argv.slice(2);
writeFileSync(FAKE_ARGS, JSON.stringify(args));
const toFile = args.includes("-o");
const save = (text) => toFile && writeFileSync(args[args.indexOf("-o") + 1], text);
save(FAKE_ANSWER);

if (FAKE_MODE === "helper") {
  // The helper ignores the polite stop signal and keeps the output open.
  spawn(process.execPath, ["-e", "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)"], { stdio: ["ignore", "inherit", "inherit"] });
  process.on("SIGTERM", () => process.exit(0));
} else if (FAKE_MODE === "hang") {
  process.on("SIGTERM", () => process.exit(0));
  setInterval(() => {}, 1000);} else if (FAKE_MODE === "deaf") {
  process.exit(0);
} else if (FAKE_MODE === "chatty-deaf") {
  process.stdout.write(FAKE_ANSWER, () => process.exit(0));
} else {
    const receipt = readFileSync(0, "utf8").match(/"receipt": (\\S+)$/)[1];
  const answer = FAKE_ANSWER.replace("RECEIPT", receipt);
  save(answer);
  const bytes = Buffer.from(answer);
  const cut = bytes.findIndex((b) => b > 127) + 1;
  if (!toFile) process.stdout.write(bytes.subarray(0, cut));
  setTimeout(() => {
    if (!toFile) process.stdout.write(bytes.subarray(cut));
    process.exitCode = Number(FAKE_EXIT);
  }, 30);
}
`;
for (const name of ["codex", "claude"]) {
  writeFileSync(join(dir, name), fake);
  chmodSync(join(dir, name), 0o755);
}
const briefFile = join(dir, "brief.md");
writeFileSync(briefFile, "Check this.");
writeFileSync(join(dir, "empty.md"), "\n");
const bigBrief = join(dir, "big.md");
writeFileSync(bigBrief, "x".repeat(5_000_000));

const good = {
  verdict: "pass",
  summary: "Fine",
  findings: [],
  scores: [],
  not_checked: [],
  next_step: "None",
  receipt: "RECEIPT",
};
const graded = {
  ...good,
  scores: [{ item: "A", criterion: "clarity", score: 3, reason: "r" }],
};
const finding = {
  severity: "minor",
  claim: "c",
  location: "l",
  evidence: "e",
  fix: "f",
};
const major = { ...finding, severity: "major" };
const fromClaude = (answer) => ({
  is_error: false,
  subtype: "success",
  structured_output: answer,
});

function check(
  answer,
  {
    author = "claude",
    exit = 0,
    args = ["--brief", briefFile],
    role = "auditor",
    mode = "",
  } = {},
) {
  const out = mkdtempSync(join(dir, "out-"));
  const argsFile = `${out}.args.json`;
  const run = spawnSync(
    process.execPath,
    [
      "scripts/agent-check.mjs",
      role,
      "--author",
      author,
      "--out",
      out,
      ...args,
    ],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${dir}${delimiter}${process.env.PATH}`,
        FAKE_ANSWER:
          typeof answer === "string" ? answer : JSON.stringify(answer),
        FAKE_EXIT: String(exit),
        FAKE_MODE: mode,
        FAKE_ARGS: argsFile,
      },
    },
  );
  const saved = readdirSync(out).map((name) =>
    JSON.parse(readFileSync(join(out, name), "utf8")),
  );
  const toolArgs = existsSync(argsFile)
    ? JSON.parse(readFileSync(argsFile, "utf8"))
    : [];
  return { code: run.status, saved, error: run.stderr, args: toolArgs };
}

test("each verdict has its own exit code and is saved", () => {
  for (const [answer, code] of [
    [good, 0],
    [{ ...good, findings: [finding] }, 0],
    [{ ...good, verdict: "fail", findings: [major] }, 1],
    [{ ...good, verdict: "cannot_tell" }, 3],
  ]) {
    const result = check(answer);
    assert.deepEqual(
      [result.code, result.saved.length],
      [code, 1],
      result.error,
    );
  }
});

test("a malformed or contradictory answer is a broken run, never a pass", () => {
  for (const answer of [
    "",
    "not json",
    "null",
    { verdict: "pass" },
    { ...good, verdict: "maybe" },
    { ...good, findings: "none" },
    { ...good, findings: [{ ...finding, severity: "huge" }] },
    { ...good, extra: 1 },
    { ...good, findings: [major] },
    { ...good, verdict: "fail" },
    { ...good, not_checked: ["a fact whose source did not open"] },
    { ...good, receipt: "made up" },
  ]) {
    const result = check(answer);
    assert.deepEqual(
      [result.code, result.saved.length],
      [2, 0],
      JSON.stringify(answer),
    );
  }
  assert.equal(check(good, { role: "mock-grader" }).code, 2);
  assert.equal(check(graded, { role: "mock-grader" }).code, 0);
  assert.equal(
    check({ ...good, not_checked: ["something"] }, { role: "peer-reviewer" })
      .code,
    0,
  );
  const contradiction = check(fromClaude({ ...good, findings: [major] }), {
    author: "codex",
  });
  assert.equal(contradiction.code, 2);
});

test("a tool that fails, hangs or ignores the brief is a broken run, even with a good answer", () => {
  assert.equal(check(good, { exit: 1 }).code, 2);
  const late = check(good, {
    mode: "hang",
    args: ["--brief", briefFile, "--minutes", "0.01"],
  });
  assert.equal(late.code, 2);
  assert.match(late.error, /did not finish/);
  const started = Date.now();
  const helper = check(good, {
    mode: "helper",
    args: ["--brief", briefFile, "--minutes", "0.01"],
  });
  assert.equal(helper.code, 2);
  assert.match(helper.error, /did not finish/);
  assert.ok(
    Date.now() - started < 10_000,
    "a helper must not keep the check open",
  );
  for (const file of [briefFile, bigBrief]) {
    const deaf = check(good, { mode: "deaf", args: ["--brief", file] });
    assert.equal(deaf.code, 2);
    assert.match(deaf.error, /did not read the whole brief/);
    assert.equal(
      check(fromClaude(good), {
        mode: "chatty-deaf",
        author: "codex",
        args: ["--brief", file],
      }).code,
      2,
    );
  }
});

test("Claude's reply must say that the run succeeded", () => {
  assert.equal(check(fromClaude(good), { author: "codex" }).code, 0);
  assert.equal(
    check({ ...fromClaude(good), is_error: true }, { author: "codex" }).code,
    2,
  );
  assert.equal(check({ structured_output: good }, { author: "codex" }).code, 2);
});

test("Russian text survives being split between two chunks", () => {
  const summary = "Мышцы человека";
  const { saved } = check(fromClaude({ ...good, summary }), {
    author: "codex",
  });
  assert.equal(saved[0].result.summary, summary);
});

test("checkers run read-only and without hooks, and blind ones without tools", () => {
  const codex = check(good).args.join(" ");
  for (const part of [
    "--strict-config",
    "agents.enabled=false",
    "--disable hooks",
    "--disable multi_agent_v2",
  ]) {
    assert.ok(codex.includes(part), part);
  }
  assert.match(codex, /--ignore-user-config -s read-only/);
  const blindCodex = check(good, { role: "mock-grader" }).args.join(" ");
  for (const part of [
    "--disable shell_tool",
    "--disable view_image",
    "--disable apps",
    'web_search="disabled"',
  ]) {
    assert.ok(blindCodex.includes(part), part);
  }
  const claude = check(fromClaude(good), { author: "codex" }).args;
  assert.ok(claude.includes("--safe-mode"));
  assert.equal(
    claude[claude.indexOf("--tools") + 1],
    "Read,Grep,Glob,WebFetch,WebSearch",
  );
  const blindClaude = check(fromClaude(good), {
    author: "codex",
    role: "mock-grader",
  }).args;
  assert.ok(blindClaude.includes("--safe-mode"));
  assert.equal(blindClaude[blindClaude.indexOf("--tools") + 1], "");
});

test("wrong input is a broken run", () => {
  for (const options of [
    { args: [] },
    { args: ["--brief", join(dir, "missing.md")] },
    { args: ["--brief", join(dir, "empty.md")] },
    { args: ["--brief", briefFile, "--diff", "no-such-branch"] },
    { args: ["--brief", briefFile, "--diff", ""] },
    { args: ["--brief", briefFile, "--minutes", "soon"] },
    { args: ["--brief", briefFile, "--diff", "HEAD"], role: "mock-grader" },
    { args: ["auditor", "--brief", briefFile] },
    { args: ["--brief", briefFile, "--out", ""] },
    { role: "captain" },
    { role: "toString" },
    { author: "someone" },
  ]) {
    assert.equal(check(good, options).code, 2, JSON.stringify(options));
  }
});
