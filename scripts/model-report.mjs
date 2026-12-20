// Checks the pinned Z-Anatomy model against the 242 muscle records and writes docs/model-report/.
// Usage: node scripts/model-report.mjs [--from-facts] [--check]
//   (none)       reads the .blend with Blender as a Python module, then writes facts, report.json and report.md
//   --from-facts skips Blender and rebuilds the report from the committed facts.jsonl
//   --check      writes nothing; fails if the committed report differs from a rebuild (what CI runs)
// Two runs on the same inputs give the same files. See docs/specs/5-model-report.md.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAll } from "../src/data/load.mjs";
import { findPinned } from "./lib/find-ta2.mjs";
import { buildReport, parseFacts, validateFacts } from "./lib/model-report.mjs";
import { renderMarkdown } from "./lib/model-report-render.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "docs/model-report");

export const PINS = {
  zipRel: "vendor-models/z-anatomy/4a317a3b/Z-Anatomy.zip",
  zipSha256: "e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736",
  blendMember: "Z-Anatomy/Startup.blend",
  blendBytes: 306838281,
  blendSha256:
    "9f08a17ea0115fed80b2a73ecdf0a1bc2ab2f6956f37c593ce23d513ea35afcd",
  pythonRel: "vendor-models/tools/bpy/bin/python",
};

function sha256(path) {
  return new Promise((resolve, reject) => {
    const h = createHash("sha256");
    createReadStream(path)
      .on("data", (d) => h.update(d))
      .on("end", () => resolve(h.digest("hex")))
      .on("error", reject);
  });
}

const read = (name) => JSON.parse(readFileSync(join(OUT, name), "utf8"));

export function makeReport() {
  const { muscles, expected } = loadAll();
  const facts = validateFacts(
    parseFacts(readFileSync(join(OUT, "facts.jsonl"), "utf8")),
  );
  if (facts.header.source.sha256 !== PINS.blendSha256)
    throw new Error("facts.jsonl was not made from the pinned Startup.blend");
  const report = buildReport({
    records: muscles,
    regionOrder: Object.keys(expected.regions),
    facts,
    mapping: read("mapping.json"),
    published: read("published-values.json"),
    research: read("research-numbers.json"),
  });
  return { report, markdown: renderMarkdown(report) };
}

function biomeFormat(path) {
  execFileSync("pnpm", ["exec", "biome", "format", "--write", path], {
    cwd: root,
    stdio: "ignore",
  });
}

async function extractFacts() {
  let zip;
  try {
    zip = findPinned(root, PINS.zipRel, "Z-Anatomy.zip");
  } catch (e) {
    throw new Error(
      `${e.message}\nThe model is a git-ignored download. See docs/specs/5-model-report.md, "Before you run it".`,
    );
  }
  const zipSha = await sha256(zip);
  if (zipSha !== PINS.zipSha256)
    throw new Error(
      `Z-Anatomy.zip has SHA-256 ${zipSha}, not the pinned ${PINS.zipSha256}. Not reading it.`,
    );
  let python;
  try {
    python = findPinned(root, PINS.pythonRel, "Python with bpy");
  } catch (e) {
    throw new Error(
      `${e.message}\nMake it as described in docs/specs/5-model-report.md, "Before you run it".`,
    );
  }
  const unpacked = join(dirname(zip), "unpacked");
  const blend = join(unpacked, "Startup.blend");
  if (!existsSync(blend)) {
    mkdirSync(unpacked, { recursive: true });
    const r = spawnSync(
      "unzip",
      ["-j", "-n", "-d", unpacked, zip, PINS.blendMember],
      { encoding: "utf8" },
    );
    if (r.error || r.status !== 0)
      throw new Error(
        `Could not extract Startup.blend from the zip with unzip: ${r.error?.message ?? r.stderr}`,
      );
  }
  if (statSync(blend).size !== PINS.blendBytes)
    throw new Error("Startup.blend has an unexpected size. Not reading it.");
  const blendSha = await sha256(blend);
  if (blendSha !== PINS.blendSha256)
    throw new Error(
      `Startup.blend has SHA-256 ${blendSha}, not the pinned ${PINS.blendSha256}. Not reading it.`,
    );
  const tmp = mkdtempSync(join(tmpdir(), "model-facts-"));
  try {
    const out = join(tmp, "facts.jsonl");
    console.log("reading the .blend with Blender (about half a minute) ...");
    // -I: the Python of the environment only, no user site, no PYTHONPATH, no script directory on the path.
    const r = spawnSync(
      python,
      ["-I", join(root, "scripts/extract-model-facts.py"), blend, out],
      {
        encoding: "utf8",
        maxBuffer: 1 << 28,
        env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "" },
      },
    );
    if (r.error || r.status !== 0)
      throw new Error(
        `Blender could not read the model:\n${r.error?.message ?? ""}${r.stderr?.slice(-2000) ?? ""}`,
      );
    mkdirSync(OUT, { recursive: true });
    renameSync(out, join(OUT, "facts.jsonl"));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function summary({ report }) {
  const t = report.totals;
  console.log(
    `muscles: ${t.total}  present ${t.present}  missing ${t.missing}  wrong ${t.wrong}`,
  );
  console.log(
    `matched: ${t.match.exact} exact, ${t.match.parts} as parts, ${t.match.none} none`,
  );
  console.log(
    `attachment areas on the wrong side: ${report.attachments.wrong.length} of ${report.attachments.checked}`,
  );
  for (const c of report.comparison)
    console.log(
      `  ${c.verdict.padEnd(9)} ${c.item}: research ${c.expected}, measured ${c.measured}`,
    );
}

async function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  if (!args.includes("--from-facts") && !check) await extractFacts();
  const made = makeReport();
  if (check) {
    const jsonOk =
      JSON.stringify(read("report.json")) ===
      JSON.stringify(JSON.parse(JSON.stringify(made.report)));
    const mdOk = readFileSync(join(OUT, "report.md"), "utf8") === made.markdown;
    if (!jsonOk || !mdOk) {
      console.error(
        "The committed report differs from the report rebuilt from the committed facts. Run: pnpm model:report -- --from-facts",
      );
      process.exit(1);
    }
    console.log("the committed report matches the committed facts");
    return;
  }
  writeFileSync(
    join(OUT, "report.json"),
    `${JSON.stringify(made.report, null, 2)}\n`,
  );
  writeFileSync(join(OUT, "report.md"), made.markdown);
  biomeFormat(join(OUT, "report.json"));
  summary(made);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
