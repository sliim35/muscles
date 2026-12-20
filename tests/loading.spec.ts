import { expect, type Page, type Route, test } from "@playwright/test";

// Loading, failing, retrying and choosing while the model is not there yet. The files are held back or refused with
// page.route, so every case is a real network event of the page.

type Inventory = {
  lights: number;
  groups: number;
  children: number;
  geometries: number;
  textures: number;
};
type Hook = {
  loaded(): boolean;
  inventory(): Inventory;
  camera(): { position: number[]; target: number[] };
};
const hook = <T>(page: Page, fn: (v: Hook) => T) =>
  page.evaluate(`(${fn.toString()})(window.__viewer)`) as Promise<T>;
const loaded = (page: Page) =>
  page.waitForFunction(() =>
    (
      window as unknown as { __viewer?: { loaded(): boolean } }
    ).__viewer?.loaded(),
  );
const waitForHook = (page: Page) =>
  page.waitForFunction(() => "__viewer" in window);
const inventory = (page: Page) => hook(page, (v) => v.inventory());

const glb = "**/models/*.glb";
const isMuscles = (route: Route) => route.request().url().includes(".muscles.");

test.describe("loading", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      Boolean(test.info().project.use.hasTouch),
      "phone is postponed (docs/specs/7-viewer.md)",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("when one file fails and another arrives later, the retry button stays and no progress text comes back; the retry then works", async ({
    page,
  }) => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => {
      release = r;
    });
    await page.route(glb, async (route) => {
      if (isMuscles(route)) return route.abort();
      await gate;
      await route.continue();
    });
    await page.goto("/en/");
    const retry = page.getByRole("button", { name: "Try again" });
    await expect(retry).toBeVisible();
    release();
    // The held file arrives after the failure and reports its progress; none of it may bring the loading text back.
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    await expect(retry).toBeVisible();
    await expect(page.locator(".oi-progress")).toHaveCount(0);
    await expect(page.getByText("Loading the 3D model")).toHaveCount(0);

    await page.unroute(glb);
    await retry.click();
    await loaded(page);
    await expect(retry).toHaveCount(0);
  });

  test("after two failed attempts and one that works, the scene holds what one clean load holds", async ({
    page,
    context,
  }) => {
    const clean = await context.newPage();
    await clean.emulateMedia({ reducedMotion: "reduce" });
    await clean.goto("/en/");
    await loaded(clean);
    const expected = await inventory(clean);
    await clean.close();

    let failing = true;
    await page.route(glb, (route) =>
      failing && isMuscles(route) ? route.abort() : route.continue(),
    );
    await page.goto("/en/");
    const retry = page.getByRole("button", { name: "Try again" });
    await expect(retry).toBeVisible();
    await retry.click();
    await expect(retry).toBeVisible();
    // The second failure has been shown again, not the first one left over.
    failing = false;
    await retry.click();
    await loaded(page);
    await page.waitForTimeout(300);
    expect(await inventory(page)).toEqual(expected);
  });

  test("a muscle and a side chosen while the files are held back are applied when they arrive", async ({
    page,
  }) => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => {
      release = r;
    });
    await page.route(glb, async (route) => {
      await gate;
      await route.continue();
    });
    await page.goto("/en/");
    await waitForHook(page);
    await expect(page.getByText("Loading the 3D model")).toBeVisible();
    await page.getByRole("radio", { name: /^Back/ }).click();
    await page.getByRole("combobox").fill("Biceps brachii");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Biceps brachii muscle",
    );
    release();
    await loaded(page);
    await expect
      .poll(async () => {
        const c = await hook(page, (v) => v.camera());
        return (c.position[2] ?? 0) - (c.target[2] ?? 0);
      })
      .toBeLessThan(-0.1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Biceps brachii muscle",
    );
    await expect(page.getByRole("radio", { name: /^Back/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  for (const [lang, where, title, next] of [
    ["en", "about", "Infraspinatus muscle", "Teres minor muscle"],
    ["ru", "credits", "Подостная мышца", "Малая круглая мышца"],
  ] as const)
    test(`a muscle chosen with the keyboard in the search on ${where} (${lang}) opens the Atlas with it, its title has the focus and N works at once`, async ({
      page,
    }) => {
      await page.goto(`/${lang}/${where}/`);
      await waitForHook(page);
      const search = page.getByRole("combobox");
      // The field shows this key on every page.
      await page.keyboard.press("Slash");
      await expect(search).toBeFocused();
      await page.keyboard.type(lang === "en" ? "Infraspin" : "Подост");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`/${lang}/$`));
      await loaded(page);
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toHaveText(title);
      await expect(h1).toBeFocused();
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await page.keyboard.press("KeyN");
      await expect(h1).toHaveText(next);
    });

  for (const [name, reply] of [
    [
      "is empty",
      {
        status: 200,
        body: JSON.stringify({ files: [], meshes: [], muscles: [] }),
      },
    ],
    ["answers 404", { status: 404, body: "not found" }],
    ["is not JSON", { status: 200, body: "<html>" }],
  ] as const)
    test(`a manifest that ${name} is a failure with the retry button, and no pin or progress`, async ({
      page,
    }) => {
      await page.route("**/models/manifest.json", (route) =>
        route.fulfill({ ...reply, contentType: "application/json" }),
      );
      await page.goto("/en/");
      await expect(
        page.getByRole("button", { name: "Try again" }),
      ).toBeVisible();
      await expect(page.getByText("Loading the 3D model")).toHaveCount(0);
      await expect(page.locator(".pin")).toHaveAttribute("data-on", "0");
    });
});
