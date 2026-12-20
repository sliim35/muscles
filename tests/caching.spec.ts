import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { expect, test } from "@playwright/test";

// What the browser is told about caching decides whether a returning learner downloads the 3D files again.
// A 3D file may be cached for a year only if its name carries a hash of its content, because then it never
// changes under one name. The tests below check the rule in `public/_headers`, the names and hashes of the
// real files, and the answers of `wrangler dev`, which applies `_headers` the way the deployed site does.
// Test data lives in memory or in Playwright's own output folder, so it can never reach `dist` or a release.
const immutable = "public, max-age=31556952, immutable";
const revalidates = /(^|,\s*)(max-age=0|no-cache)(\s*,|$)/;

interface Rule {
  pattern: string;
  cacheControl: string[];
}

/** Reads the `_headers` format: a path on its own line, then indented `Name: value` lines. */
function parseHeaders(text: string): Rule[] {
  const rules: Rule[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "" || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      rules.push({ pattern: line.trim(), cacheControl: [] });
    } else {
      const [name, ...rest] = line.trim().split(":");
      if (name?.toLowerCase() === "cache-control")
        rules.at(-1)?.cacheControl.push(rest.join(":").trim());
    }
  }
  return rules;
}

/** All Cache-Control values the rules give to one path. `*` matches any text, `:name` matches one path part. */
function cacheControlFor(rules: Rule[], path: string): string[] {
  return rules
    .filter((rule) =>
      new RegExp(
        `^${rule.pattern
          .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
          .replace(/\*/g, ".*")
          .replace(/:[A-Za-z]\w*/g, "[^/]+")}$`,
      ).test(path),
    )
    .flatMap((rule) => rule.cacheControl);
}

/** Problems with the rules for a given list of model file names. Empty means the rules are right. */
function checkRules(headersText: string, glbNames: string[]): string[] {
  const rules = parseHeaders(headersText);
  const problems: string[] = [];
  // Cloudflare also knows rules for one host and the removal of a header. These checks read paths only, so
  // neither may be used here without teaching the checks about it.
  for (const line of headersText.split("\n"))
    if (/^https?:/i.test(line) || /^\s+!/.test(line))
      problems.push(`not covered by these checks: ${line.trim()}`);
  for (const name of glbNames) {
    const got = cacheControlFor(rules, `/models/${name}`);
    if (got.length !== 1 || got[0] !== immutable)
      problems.push(`${name} gets [${got.join(" | ")}], not [${immutable}]`);
  }
  const manifest = cacheControlFor(rules, "/models/manifest.json");
  if (manifest.length > 0)
    problems.push(
      `manifest.json gets [${manifest.join(" | ")}], and must keep the revalidating default`,
    );
  const script = cacheControlFor(rules, "/_astro/index.abc123.js");
  if (script.length !== 1 || script[0] !== immutable)
    problems.push(`/_astro files get [${script.join(" | ")}]`);
  return problems;
}

/** Problems with model files: each name must end in the first 12 hex digits of the SHA-256 of its bytes. */
function checkModelFiles(files: { name: string; bytes: Buffer }[]): string[] {
  const problems: string[] = [];
  for (const { name, bytes } of files) {
    const named = /\.([0-9a-f]{12})\.glb$/.exec(name)?.[1];
    if (!named) {
      problems.push(`${name} has no hash in its name`);
      continue;
    }
    const actual = createHash("sha256")
      .update(bytes)
      .digest("hex")
      .slice(0, 12);
    if (named !== actual)
      problems.push(`${name} says ${named}, its content is ${actual}`);
  }
  return problems;
}

function glbFilesIn(directory: string): { name: string; bytes: Buffer }[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".glb"))
    .map((name) => ({ name, bytes: readFileSync(`${directory}/${name}`) }));
}

const headersFile = readFileSync("public/_headers", "utf8");
const sample = Buffer.from("a model");
const sampleHash = createHash("sha256")
  .update(sample)
  .digest("hex")
  .slice(0, 12);
const sampleName = `arm.${sampleHash}.glb`;

test("the rules in public/_headers fit hashed model names", () => {
  expect(checkRules(headersFile, [sampleName])).toEqual([]);
});

test("a changed rule is caught", () => {
  const withoutModelRule = headersFile.replace(
    /\/models\/\*\.glb\n\s+Cache-Control:.*\n/,
    "",
  );
  expect(withoutModelRule).not.toBe(headersFile);
  expect(checkRules(withoutModelRule, [sampleName]).length).toBeGreaterThan(0);

  const shorter = headersFile.replace(
    /(\/models\/\*\.glb\n\s+Cache-Control: public, max-age=)\d+/,
    "$13600",
  );
  expect(shorter).not.toBe(headersFile);
  expect(checkRules(shorter, [sampleName]).length).toBeGreaterThan(0);

  const manifestAsWell = `${headersFile}\n/models/manifest.json\n  Cache-Control: public, max-age=31556952\n`;
  expect(checkRules(manifestAsWell, [sampleName]).length).toBeGreaterThan(0);

  const placeholder = `${headersFile}\n/models/:name.json\n  Cache-Control: public, max-age=31556952\n`;
  expect(checkRules(placeholder, [sampleName]).length).toBeGreaterThan(0);

  const oneHost = `${headersFile}\nhttps://muscles.mdvoy.org/models/manifest.json\n  Cache-Control: public, max-age=31556952\n`;
  expect(checkRules(oneHost, [sampleName]).length).toBeGreaterThan(0);

  const removed = `${headersFile}\n/models/arm*\n  ! Cache-Control\n`;
  expect(checkRules(removed, [sampleName]).length).toBeGreaterThan(0);
});

test("a model file without a correct hash is caught", () => {
  expect(checkModelFiles([{ name: sampleName, bytes: sample }])).toEqual([]);
  expect(checkModelFiles([{ name: "arm.glb", bytes: sample }])).toHaveLength(1);
  expect(
    checkModelFiles([{ name: "arm.000000000000.glb", bytes: sample }]),
  ).toHaveLength(1);
  expect(
    checkModelFiles([{ name: sampleName, bytes: Buffer.from("changed") }]),
  ).toHaveLength(1);
});

test("a model file in a subfolder is found", () => {
  const directory = test.info().outputPath("models");
  mkdirSync(`${directory}/arms`, { recursive: true });
  writeFileSync(`${directory}/arms/arm.glb`, sample);
  const files = glbFilesIn(directory);
  expect(files.map((file) => file.name)).toEqual(["arms/arm.glb"]);
  expect(checkModelFiles(files)).toHaveLength(1);
});

test("every 3D file in the project has a hash that matches its content", () => {
  // Nothing to look at until the 3D files arrive with issue 6. Then each one is checked, hashed or not.
  const source = glbFilesIn("public/models");
  const built = glbFilesIn("dist/models");
  expect(
    built.map((file) => file.name).sort(),
    "the build holds every 3D file",
  ).toEqual(source.map((file) => file.name).sort());
  const files = [...source, ...built];
  expect(checkModelFiles(files)).toEqual([]);
  expect(
    checkRules(
      headersFile,
      files.map((file) => file.name),
    ),
  ).toEqual([]);
});

test("built script and style files are cached for a year", async ({
  request,
}) => {
  const page = await (await request.get("/ru/")).text();
  const asset = /(?:src|href)="(\/_astro\/[^"]+\.(?:js|css))"/.exec(page)?.[1];
  expect(asset, "the page links one hashed file").toBeTruthy();
  const response = await request.get(asset!);
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe(immutable);
});

test("served 3D files are cached for a year and the manifest is revalidated", async ({
  request,
}) => {
  const served = glbFilesIn("dist/models");
  test.skip(served.length === 0, "no 3D files in the build yet (issue 6)");
  for (const { name } of served) {
    const response = await request.get(`/models/${name}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe(immutable);
  }
  const manifest = await request.get("/models/manifest.json");
  expect(manifest.status()).toBe(200);
  expect(manifest.headers()["cache-control"]).toMatch(revalidates);
});
