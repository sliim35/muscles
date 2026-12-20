// Takes a screenshot of every prototype page in every state, in both languages, at desktop and phone size.
// Run from the repository root: node docs/design/capture.mjs [filter]
// The filter is any part of a file name, for example "feedback" or "--en--phone".
// The script fails if a page scrolls sideways, logs an error, asks for anything outside this folder,
// or has an accessibility violation that axe can detect.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "screenshots");
const filter = process.argv[2] ?? "";

const sizes = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  // 1.5 keeps phone text sharp enough to judge and the files small.
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1.5,
    isMobile: true,
    hasTouch: true,
  },
};

// The pictures are stored with a reduced palette, about a quarter of the size. The project does not
// depend on sharp itself, so the script borrows the copy that Astro installs and goes without it,
// with larger files, if that copy is missing.
let sharp;
try {
  sharp = createRequire(import.meta.resolve("astro/package.json"))("sharp");
} catch {
  console.warn("sharp was not found: the pictures stay at full size");
}

// The colour-vision filters matter for colour, not for layout: one size is enough.
const desktopOnly = ["protan", "deutan", "tritan"];

const pages = [];
for (const file of (await readdir(here)).filter((name) =>
  name.endsWith(".html"),
)) {
  const html = await readFile(join(here, file), "utf8");
  const states = /data-states="([^"]*)"/.exec(html)?.[1].split(" ") ?? [""];
  for (const state of states) pages.push({ file, state });
}

const problems = [];
const browser = await chromium.launch();
if (!filter) await rm(out, { recursive: true, force: true });

for (const [size, options] of Object.entries(sizes)) {
  const context = await browser.newContext({
    ...options,
    reducedMotion: "reduce",
  });
  for (const { file, state } of pages) {
    for (const lang of ["ru", "en"]) {
      const name = [file.replace(".html", ""), state, lang, size]
        .filter(Boolean)
        .join("--");
      if (!name.includes(filter)) continue;
      if (size === "phone" && desktopOnly.includes(state)) continue;

      const page = await context.newPage();
      const note = (text) => problems.push(`${name}: ${text}`);
      page.on("console", (m) => m.type() === "error" && note(m.text()));
      page.on("pageerror", (error) => note(String(error)));
      page.on("requestfailed", (r) => note(`failed request ${r.url()}`));
      page.on("request", (r) => {
        if (!r.url().startsWith("file:") && !r.url().startsWith("data:"))
          note(`remote request ${r.url()}`);
      });

      const url = pathToFileURL(join(here, file));
      url.search = new URLSearchParams({ lang, ...(state && { state }) });
      await page.goto(url.href);
      await page.evaluate(() => document.fonts.ready);

      const wide = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      if (wide > 0) note(`scrolls sideways by ${wide}px`);

      // axe would read the style sheets with a request that a file: page refuses.
      const axe = await new AxeBuilder({ page })
        .options({ preload: false })
        .withTags([
          "wcag2a",
          "wcag2aa",
          "wcag21a",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ])
        .analyze();
      for (const v of axe.violations)
        note(
          `axe ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
        );

      // A phone picture shows the whole page. Parts sized from the screen height keep the size
      // they have on a real phone, and the fixed tab bar lands at the bottom of the picture.
      if (size === "phone") {
        const height = await page.evaluate(() => {
          for (const el of document.querySelectorAll(".stage, .detail")) {
            el.style.height = `${el.getBoundingClientRect().height}px`;
            el.style.maxHeight = "none";
          }
          return document.documentElement.scrollHeight;
        });
        await page.setViewportSize({
          width: options.viewport.width,
          height: Math.max(height, options.viewport.height),
        });
      }
      const app = await page.evaluate(() =>
        document.body.classList.contains("app"),
      );
      const shot = await page.screenshot({
        fullPage: size === "phone" || !app,
      });
      const small = sharp
        ? await sharp(shot)
            .png({ palette: true, quality: 70, effort: 10, dither: 0 })
            .toBuffer()
        : shot;
      await mkdir(out, { recursive: true });
      await writeFile(join(out, `${name}.png`), small);
      await page.close();
      console.log(name);
    }
  }
  await context.close();
}
await browser.close();

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n${problems.join("\n")}`);
  process.exit(1);
}
