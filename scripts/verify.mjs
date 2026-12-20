// The definition of done. Steps in one row run at the same time; every step must exist and pass.
// GitHub runs the browser tests on several machines (.github/workflows/verify.yml), so there `--without-browser` is set.
import { spawn } from "node:child_process";

const rows = [
  ["lint", "check:agents", "check:muscles", "check:models", "test:unit"],
  ["build"],
  ["typecheck", "check:deploy", "test:e2e"],
].map((row) =>
  row.filter(
    (step) =>
      step !== "test:e2e" || !process.argv.includes("--without-browser"),
  ),
);

function run(step) {
  return new Promise((done) => {
    const started = Date.now();
    const child = spawn("pnpm", ["run", step], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let log = "";
    const keep = (d) => {
      log += d;
    };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    child.on("error", (e) =>
      done({ step, ok: false, log: e.message, seconds: 0 }),
    );
    child.on("close", (code) =>
      done({
        step,
        ok: code === 0,
        log,
        seconds: (Date.now() - started) / 1000,
      }),
    );
  });
}

for (const row of rows) {
  const results = await Promise.all(row.map(run));
  for (const { step, ok, seconds } of results)
    console.log(`${ok ? "pass" : "FAIL"}  ${step} (${seconds.toFixed(1)}s)`);
  const failed = results.filter((r) => !r.ok);
  if (failed.length) {
    for (const { step, log } of failed) console.error(`\n--- ${step}\n${log}`);
    process.exit(1);
  }
}
