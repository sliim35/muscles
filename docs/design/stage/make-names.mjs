// Writes names.js: the names of all muscles for the prototype, copied from the records.
// Run from the repository root: node docs/design/stage/make-names.mjs
// The prototype opens from the disk without a build, so it cannot read the records itself.
// capture.mjs fails when names.js and the records differ. Run pnpm format after this command: the
// formatter of the repository sets the file in its own way.
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");

const bare = (latin) =>
  latin
    .trim()
    .replace(/^(Musculus|Musculi|M\.|Mm\.)\s+/i, "")
    .toLowerCase();

/** The names of the prototype, built from the records and the model report. */
export async function buildNames() {
  const records = JSON.parse(
    await readFile(join(root, "src/data/muscles.json"), "utf8"),
  );
  const report = JSON.parse(
    await readFile(join(root, "docs/model-report/report.json"), "utf8"),
  );
  const inModel = new Map(report.muscles.map((m) => [m.id, m.status]));
  return records.map((r) => {
    const la = r.names.la.text;
    // the older Latin forms that Russian courses print, when they differ by more than "M."
    const also = (r.names.ru.printedLatin ?? "")
      .split(";")
      .map((p) => p.trim())
      .filter((p) => p && bare(p) !== bare(la));
    return {
      id: r.id,
      region: r.region,
      ru: r.names.ru.text,
      la,
      en: r.names.en.text,
      ...(also.length ? { also } : {}),
      // false: the model has no mesh for this muscle (docs/model-report/report.json)
      ...(inModel.get(r.id) === "missing" ? { shape: false } : {}),
    };
  });
}

const asFile = (names) =>
  `// Written by make-names.mjs from src/data/muscles.json and docs/model-report/report.json. Do not edit.\nwindow.STAGE_NAMES = ${JSON.stringify(names, null, 1)};\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const names = await buildNames();
  await writeFile(join(here, "names.js"), asFile(names));
  console.log(`names.js: ${names.length} muscles`);
}
