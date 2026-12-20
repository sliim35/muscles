import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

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
