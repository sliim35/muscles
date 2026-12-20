// The last job of .github/workflows/verify.yml. GitHub gives one common result for all browser jobs, and that one can
// be "success" although a job was cancelled. So this reads the result of each job: the answer of
// GET /repos/{owner}/{repo}/actions/runs/{id}/jobs on standard input, the number of browser jobs as argument.
import { readFileSync } from "node:fs";

/** What keeps the run from passing: one line for each job that is missing, doubled, unexpected or not successful. */
export function problems(jobs, browsers) {
  if (!Number.isInteger(browsers) || browsers < 1)
    throw new Error("the number of browser jobs is needed");
  const wanted = [
    "checks",
    ...Array.from({ length: browsers }, (_, i) => `browser (${i + 1})`),
  ];
  const out = [];
  for (const name of wanted) {
    const found = jobs.filter((j) => j.name === name);
    if (found.length !== 1)
      out.push(`${name}: ${found.length} results instead of 1`);
    else if (found[0].status !== "completed")
      out.push(`${name}: ${found[0].status}`);
    else if (found[0].conclusion !== "success")
      out.push(`${name}: ${found[0].conclusion}`);
  }
  for (const { name } of jobs)
    if (name !== "verify" && !wanted.includes(name))
      out.push(`${name}: not expected`);
  return out;
}

if (import.meta.main) {
  const { jobs } = JSON.parse(readFileSync(0, "utf8"));
  const found = problems(jobs, Number(process.argv[2]));
  console.log(found.length ? found.join("\n") : `all ${jobs.length - 1} pass`);
  process.exitCode = found.length ? 1 : 0;
}
