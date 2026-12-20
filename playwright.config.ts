import { defineConfig, devices } from "@playwright/test";

const port = 4329;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  // Serves the production build in Cloudflare's runtime, so run `pnpm build` first (`pnpm verify` does).
  // `astro preview` is not used: it moves to the background when an agent starts it.
  webServer: {
    command: `wrangler dev --port ${port}`,
    url: `http://localhost:${port}/ru/`,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});
