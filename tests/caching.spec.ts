import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

// What the browser is told about caching decides whether a returning learner downloads the 3D files again.
// These run against `wrangler dev`, which applies `public/_headers` the way the deployed site does.
const immutable = "public, max-age=31556952, immutable";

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

// The 3D files arrive with issue 6. Until then there is nothing to serve, so the check waits.
const models = existsSync("dist/models") ? readdirSync("dist/models") : [];
const hashed = models.filter((name) => /\.[0-9a-f]{12}\.glb$/.test(name));

test("hashed 3D files are cached for a year, the manifest is not", async ({
  request,
}) => {
  test.skip(hashed.length === 0, "no 3D files in the build yet (issue 6)");
  for (const name of hashed) {
    const response = await request.get(`/models/${name}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe(immutable);
  }
  const manifest = await request.get("/models/manifest.json");
  expect(manifest.status()).toBe(200);
  expect(manifest.headers()["cache-control"]).not.toContain("immutable");
});
