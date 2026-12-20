// Checks the committed model files in public/models/ against their manifest: hashes, IDs, sides, licences,
// excluded parts, limits and what is inside the files. No Blender and no source model are needed.
// Usage: node scripts/check-models.mjs   (also a step of pnpm verify)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAll } from "../src/data/load.mjs";
import { checkModels } from "./lib/model-check.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "public/models");

export function diskIo(folder = dir) {
  const creditsPath = join(folder, "CREDITS.md");
  return {
    read: (name) =>
      existsSync(join(folder, name))
        ? new Uint8Array(readFileSync(join(folder, name)))
        : null,
    list: () => readdirSync(folder).filter((f) => f.endsWith(".glb")),
    credits: existsSync(creditsPath) ? readFileSync(creditsPath, "utf8") : null,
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
  const { muscles, rowIndex } = loadAll();
  const problems = await checkModels(manifest, diskIo(), {
    muscles,
    officialRanges: rowIndex.official,
  });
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
