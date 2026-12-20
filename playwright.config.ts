import { createHash } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Each working copy gets its own port, so agents can run tests at the same time.
const hash = createHash("sha256")
  .update(import.meta.dirname)
  .digest();
const port = 20_000 + (hash.readUInt16BE() % 10_000);
const debuggerPort = port + 10_000;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  // Without a graphics chip each 3D view is drawn by several cores, so one worker for every two cores is too many.
  // GitHub's machines draw the 3D view several times slower, so a test may wait longer there for the same result.
  ...(process.env.CI
    ? { timeout: 90_000, expect: { timeout: 15_000 } }
    : { workers: 3 }),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  // Serves the production build in Cloudflare's runtime, so run `pnpm build` first (`pnpm verify` does).
  // `astro preview` is not used: it moves to the background when an agent starts it.
  webServer: {
    command: `wrangler dev --port ${port} --inspector-port ${debuggerPort}`,
    url: `http://localhost:${port}/ru/`,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});
