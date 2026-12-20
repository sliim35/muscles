// Checks the committed model files in public/models/ against their manifest: hashes, IDs, sides, licences,
// excluded parts, limits and what is inside the files. No Blender and no source model are needed.
// Usage: node scripts/check-models.mjs   (also a step of pnpm verify)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAll } from "../src/data/load.mjs";
import { checkModels } from "./lib/model-check.mjs";
import { checkAllowlist } from "./lib/model-export.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "public/models");

// Every file of the folder is listed, whatever its name or type, so a stray file is reported and never deleted.
export function diskIo(folder = dir) {
  return {
    read: (name) =>
      existsSync(join(folder, name))
        ? new Uint8Array(readFileSync(join(folder, name)))
        : null,
    list: () => readdirSync(folder),
  };
}

const json = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

// Everything the checks compare the manifest with. The allowlist is checked here too, so that a mutated
// allowlist cannot pass by agreeing with a mutated manifest.
export async function loadContext() {
  const { muscles, rowIndex, ta2: chapter } = loadAll();
  const allowlist = json("scripts/model-export/allowlist.json");
  const report = json("docs/model-report/report.json");
  const reportMeshes = new Map(
    report.muscles
      .filter((m) => m.region === allowlist.region)
      .map((m) => [
        m.id,
        m.meshes.filter((x) => x.side === allowlist.side).map((x) => x.name),
      ]),
  );
  const credits = {
    en: (await import("../src/locales/en.ts")).en,
    ru: (await import("../src/locales/ru.ts")).ru,
  };
  return {
    muscles,
    chapter,
    officialRanges: rowIndex.official,
    allowlist,
    anatomy: json("scripts/model-export/attachment-sources.json"),
    credits,
    allowlistProblems: checkAllowlist(allowlist, {
      muscles,
      reportMeshes,
      officialRanges: rowIndex.official,
      chapter,
    }),
  };
}

async function main() {
  if (!existsSync(join(dir, "manifest.json"))) {
    console.error(
      "public/models/manifest.json is missing. Run: pnpm model:build",
    );
    process.exit(1);
  }
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const ctx = await loadContext();
  const problems = [
    ...ctx.allowlistProblems,
    ...(await checkModels(manifest, diskIo(), ctx)),
  ];
  if (problems.length) {
    console.error(
      `public/models has ${problems.length} problem${problems.length === 1 ? "" : "s"}:`,
    );
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(
    `public/models: ${manifest.meshes.length} meshes in ${manifest.files.length} files, all checks pass`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
