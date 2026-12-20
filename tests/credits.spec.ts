import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const manifest = JSON.parse(
  readFileSync("public/models/manifest.json", "utf8"),
) as { files: { path: string; bytes: number }[] };

const pages = {
  ru: {
    link: "Авторы модели",
    heading: "Авторы и лицензия 3D-модели",
    author: "Kousaku Okubo",
    changes: "Что мы изменили",
    conditions: "Условия лицензии CC BY-SA 4.0",
  },
  en: {
    link: "Credits",
    heading: "Credits and licence of the 3D model",
    author: "Kousaku Okubo",
    changes: "What we changed",
    conditions: "Conditions of CC BY-SA 4.0",
  },
} as const;
const notice =
  "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International";

for (const lang of ["ru", "en"] as const) {
  const t = pages[lang];

  test(`a learner reaches the credits from the footer in ${lang}, with the notice, the licence and plain downloads`, async ({
    page,
    request,
  }) => {
    await page.goto(`/${lang}/`);
    const link = page
      .getByRole("contentinfo")
      .getByRole("link", { name: t.link });
    if (test.info().project.use.hasTouch) await link.tap();
    else await link.click();
    await expect(page).toHaveURL(`/${lang}/credits/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.heading);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);

    const main = page.getByRole("main");
    await expect(main).toContainText(t.author);
    await expect(main).toContainText("Gauthier Kervyn");
    await expect(main).toContainText(t.changes);
    await expect(page.getByTestId("bodyparts3d-notice")).toHaveText(notice);
    await expect(
      main.locator('a[href="https://creativecommons.org/licenses/by-sa/4.0/"]'),
    ).toBeVisible();
    // the intro sends the learner to the conditions of the licence, in the language of the page
    await expect(
      main.getByRole("link", { name: t.conditions }),
    ).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
    );
    await expect(
      main.locator(
        'a[href="https://creativecommons.org/licenses/by/4.0/deed.en"]',
      ),
    ).toBeVisible();

    // plain links to the four files and the list, each of which downloads, at the size the manifest gives
    const hrefs = await page
      .getByTestId("model-downloads")
      .getByRole("link")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs).toEqual([
      ...manifest.files.map((f) => `/models/${f.path}`),
      "/models/manifest.json",
    ]);
    for (const f of manifest.files) {
      const res = await request.get(`/models/${f.path}`);
      expect(res.status()).toBe(200);
      expect((await res.body()).length).toBe(f.bytes);
    }
    expect((await request.get("/models/manifest.json")).status()).toBe(200);
  });

  test(`the credits page in ${lang} is in the language switch and has no horizontal scroll`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/credits/`);
    const other = lang === "ru" ? "en" : "ru";
    await expect(
      page.getByRole("link", { name: lang === "ru" ? "English" : "Русский" }),
    ).toHaveAttribute("href", `/${other}/credits/`);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test(`the credits page in ${lang} fits a 320 px screen, with the long commit hash wrapped`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/${lang}/credits/`);
    await expect(page.getByRole("main")).toContainText(
      "4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97",
    );
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    // every sentence of the sources is its own paragraph, so none runs into the next
    const text = await page.getByRole("main").innerText();
    expect(text).not.toMatch(/Z-Anatomy\.Z-Anatomy|4\.0\.3D|4\.0\.3D-/);
  });
}
