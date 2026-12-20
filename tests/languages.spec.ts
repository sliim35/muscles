import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { messages } from "../src/locales";

const home = {
  ru: { name: "Русский", heading: "Плечо и рука" },
  en: { name: "English", heading: "Shoulder and arm" },
} as const;
type Lang = keyof typeof home;
const langs = ["ru", "en"] as const;

async function press(link: Locator) {
  // The phone project has a touch screen, so it taps as a learner would.
  if (test.info().project.use.hasTouch) await link.tap();
  else await link.click();
}

async function expectHome(page: Page, lang: Lang) {
  await expect(page).toHaveURL(`/${lang}/`);
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    home[lang].heading,
  );
}

for (const lang of langs) {
  const other = lang === "ru" ? "en" : "ru";

  test(`a learner chooses ${lang} on the start page`, async ({ page }) => {
    await page.goto("/");
    await press(page.getByRole("link", { name: home[lang].name }));
    await expectHome(page, lang);
  });

  test(`a learner switches from ${lang} to ${other}`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    await expectHome(page, lang);
    await press(page.getByRole("link", { name: home[other].name }));
    await expectHome(page, other);
  });

  test(`a learner switches from ${lang} to ${other} with the keyboard only`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/`);
    const link = page.getByRole("link", { name: home[other].name });
    for (
      let i = 0;
      i < 8 && !(await link.evaluate((el) => el === document.activeElement));
      i++
    )
      await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expectHome(page, other);
  });

  test(`the ${lang} page names both language versions for search engines`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/`);
    for (const l of langs) {
      await expect(
        page.locator(`link[rel=alternate][hreflang=${l}]`),
      ).toHaveAttribute("href", `https://muscles.mdvoy.org/${l}/`);
    }
  });
}

test("a wrong address explains itself in both languages", async ({ page }) => {
  const response = await page.goto("/no-such-page/");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Страница не найдена.")).toBeVisible();
  await expect(page.getByText("Page not found.")).toBeVisible();
});

for (const path of ["/", "/ru/", "/en/", "/404.html"]) {
  test(`${path} has no detectable accessibility problems`, async ({ page }) => {
    await page.goto(path);
    // The Atlas is drawn by a script: the check waits for its heading, as a learner does.
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const v = (await new AxeBuilder({ page }).analyze()).violations;
    expect(
      v.map(
        (x) =>
          `${x.id}: ${x.nodes.map((n) => n.html.slice(0, 80)).join(" | ")}`,
      ),
    ).toEqual([]);
  });
}

// Words a learner sees or hears come from the locale files (single key letters may stay literal).
for (const lang of ["ru", "en"] as const)
  test(`the language names, short forms and the Esc key hint on the atlas in ${lang} come from the locale file`, async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), "uses the keyboard");
    const atlas = messages[lang].atlas;
    await page.goto(`/${lang}/`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    for (const other of ["ru", "en"] as const) {
      const link = page.locator(`.lang a[hreflang="${other}"]`);
      await expect(link).toHaveText(
        `${atlas.langShort[other]}${atlas.langNames[other]}`,
      );
    }
    // Choosing a muscle shows the "back to the region" button with its key.
    await page.keyboard.press("Slash");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator(".back kbd")).toHaveText(atlas.keyEsc);
  });

// WCAG 2.5.8: a link is at least 24 px high, or has space around it. The footer links are plain lines of text.
for (const where of ["", "about/", "credits/"])
  test(`the footer links on /en/${where} are at least 24 px high`, async ({
    page,
  }) => {
    await page.goto(`/en/${where}`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll(".foot a")]
        .map((a) => ({
          text: a.textContent,
          h: a.getBoundingClientRect().height,
        }))
        .filter((b) => b.h < 24),
    );
    expect(small).toEqual([]);
    expect(await page.locator(".foot a").count()).toBeGreaterThan(0);
  });

// The model stands on these pages too, so its credit and the AI notice belong on the first screen, in the text column.
for (const lang of langs)
  test(`the about page in ${lang} shows the AI notice and the model credit without scrolling`, async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), "desktop layout");
    for (const size of [
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(size);
      await page.goto(`/${lang}/about/`);
      const h1 = page.getByRole("heading", { level: 1 });
      const early = await h1.boundingBox();
      await expect(page.getByRole("banner")).toBeVisible();
      const header = await page.getByRole("banner").boundingBox();
      const title = await h1.boundingBox();
      expect(title, "the text does not jump when the header comes").toEqual(
        early,
      );
      const foot = page.getByRole("contentinfo");
      await expect(foot).toContainText(messages[lang].notice);
      await expect(foot.getByRole("link")).toBeInViewport({ ratio: 1 });
      const box = await foot.boundingBox();
      if (!title || !header || !box) throw new Error("no layout");
      expect(box.x).toBeCloseTo(title.x, 0);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      expect(title.y - header.y - header.height).toBeGreaterThanOrEqual(16);
    }
  });

// Forced colours: the pin's dot and line are drawn in system colours that differ from the stage behind them.
test("in forced colours the pin's dot and line are visible", async ({
  page,
}) => {
  test.skip(Boolean(test.info().project.use.hasTouch), "uses the keyboard");
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.goto("/en/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.keyboard.press("Slash");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".pin")).toHaveAttribute("data-on", "1");
  const seen = await page.evaluate(() => {
    const colour = (sel: string) => {
      const style = getComputedStyle(document.querySelector(sel) as Element);
      return { back: style.backgroundColor, opacity: style.opacity };
    };
    const stage = getComputedStyle(
      document.querySelector(".stage") as Element,
    ).backgroundColor;
    return { dot: colour(".pin-dot"), line: colour(".pin-line"), stage };
  });
  expect(seen.dot.back).not.toBe(seen.stage);
  expect(seen.line.back).not.toBe(seen.stage);
  expect(Number(seen.line.opacity)).toBe(1);
});
