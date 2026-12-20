// Fails (exit 1) when the muscle list breaks a rule. Complete by default; --draft allows a muscle in unresolved.json. Run by `pnpm build` and `pnpm verify`.
import { loadAll } from "../src/data/load.mjs";
import { checkMuscles, REGIONS } from "../src/data/muscle-schema.mjs";

const requireComplete = !process.argv.includes("--draft");
const data = loadAll();
const problems = checkMuscles({ ...data, requireComplete });
if (problems.length) {
  console.error(`Muscle data failed ${problems.length} check(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
const counts = Object.fromEntries(REGIONS.map((r) => [r, 0]));
for (const m of data.muscles) counts[m.region]++;
const open = data.unresolved.length;
for (const u of data.unresolved) counts[u.region]++;
console.log(
  `Muscle data ok: ${data.muscles.length + open} entries (${data.muscles.length} with records, ${open} waiting for a sourced Russian name)`,
);
for (const r of REGIONS) console.log(`  ${r}: ${counts[r]}`);
if (open)
  console.warn(
    `INCOMPLETE: ${open} muscles have no record yet. Without --draft this fails.`,
  );
