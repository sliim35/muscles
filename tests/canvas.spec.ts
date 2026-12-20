import { expect, type Locator, type Page, test } from "@playwright/test";

const words = {
  ru: {
    home: "Атлас",
    about: "О проекте",
    name: "Русский",
    h1: { home: "Плечо и рука", about: "О проекте" },
    region: "3D-вид",
    lost: "3D-вид прервался. Восстанавливаем.",
    noJs: "Для 3D-вида нужен JavaScript.",
    noWebgl: "Этот браузер не может показать 3D-вид.",
  },
  en: {
    home: "Atlas",
    about: "About",
    name: "English",
    h1: { home: "Shoulder and arm", about: "About" },
    region: "3D view",
    lost: "The 3D view was interrupted. Restoring it.",
    noJs: "The 3D view needs JavaScript.",
    noWebgl: "This browser cannot show the 3D view.",
  },
} as const;
type Lang = keyof typeof words;
type Where = "home" | "about";
interface Route {
  lang: Lang;
  where: Where;
}
const path = (r: Route) => `/${r.lang}/${r.where === "about" ? "about/" : ""}`;

const isTouch = () => Boolean(test.info().project.use.hasTouch);

async function press(link: Locator) {
  if (isTouch()) await link.tap();
  else await link.click();
}

interface Cam {
  id: string;
  position: number[];
  target: number[];
}
// Where the camera is: its identity, position and target. (The test interface also gives matrices for atlas.spec.)
const camera = (page: Page): Promise<Cam> =>
  page.evaluate(() => {
    const c = (
      window as unknown as { __viewer: { camera(): Cam } }
    ).__viewer.camera();
    return { id: c.id, position: c.position, target: c.target };
  });
const distance = (a: number[], b: number[]) =>
  Math.hypot(...a.map((v, i) => v - (b[i] ?? 0)));

/** The learner drags the cube: by touch on the phone, by mouse on the desktop. */
async function orbit(page: Page) {
  const box = await page.locator("canvas").boundingBox();
  if (!box) throw new Error("no canvas");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (isTouch()) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      dx: number,
      dy: number,
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y: y + dy }],
      });
    await touch("touchStart", 0, 0);
    for (let i = 1; i <= 8; i++) await touch("touchMove", i * 10, i * 4);
    // The finger rests before it lifts, as a person's does. Lifting at full speed is a flick,
    // and Chromium on Linux then swallows a tap that follows within a fraction of a second.
    await page.waitForTimeout(150);
    await touch("touchEnd", 0, 0);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 80, y + 32, { steps: 8 });
    await page.mouse.up();
  }
}

async function ready(page: Page) {
  await expect(page.locator("canvas")).toHaveCount(1);
  // Ready means the model is loaded, not only that some frame was drawn.
  await page.waitForFunction(() => {
    const v = (
      window as unknown as {
        __viewer?: { frames(): number; loaded(): boolean };
      }
    ).__viewer;
    return !!v && v.loaded() && v.frames() > 0;
  });
}

/**
 * The 3D picture alone. The canvas fills the window, so a plain screenshot of it also holds the words, the card and the
 * buttons that lie over it, and those change with every page.
 */
async function picture(page: Page): Promise<Buffer> {
  const shot = await page.locator("canvas").screenshot({
    style:
      "body * { visibility: hidden !important } body canvas { visibility: visible !important }",
  });
  // Playwright can return before this style is gone, and a hidden field cannot take the focus.
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("header") as Element)
        .visibility === "visible",
  );
  return shot;
}

/**
 * The same camera, at the same place. A restored view recomputes the place from its angles, which can change the last
 * digit of a number, so a billionth of a metre is allowed.
 */
function expectSameCamera(now: Cam, then: Cam) {
  expect(now.id).toBe(then.id);
  expect(distance(now.position, then.position)).toBeLessThan(1e-9);
  expect(distance(now.target, then.target)).toBeLessThan(1e-9);
}

/** Counts the model's lit pixels in a screenshot, so that a blank view cannot pass. */
const cubePixels = (page: Page, shot: Buffer) =>
  page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes]));
    const context = new OffscreenCanvas(image.width, image.height).getContext(
      "2d",
    );
    if (!context) throw new Error("no 2D context");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    let red = 0;
    for (let i = 0; i < data.length; i += 4) {
      // A lit pixel: the model is dark brown and grey on a near black stage.
      if ((data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0) > 150) red++;
    }
    return red;
  }, shot.toString("base64"));

/** Open a page, drag the cube, and prove the drag moved the real camera. */
async function startAndMove(page: Page, url: string) {
  await page.goto(url);
  await ready(page);
  await page.evaluate(() => {
    (document.querySelector("canvas") as unknown as { __mark: string }).__mark =
      "same-canvas";
  });
  const initial = await camera(page);
  const initialShot = await picture(page);
  await orbit(page);
  // The camera glides on after the finger or the mouse is gone (damping): wait until it has stopped.
  await expect
    .poll(
      async () => {
        const a = await camera(page);
        await page.waitForTimeout(300);
        return JSON.stringify(a) === JSON.stringify(await camera(page));
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  const moved = await camera(page);
  expect(moved.id).toBe(initial.id);
  expect(distance(moved.position, initial.position)).toBeGreaterThan(0.5);
  // The picture changes too, and nothing but the learner's drag asked for it.
  await expect
    .poll(async () => (await picture(page)).equals(initialShot))
    .toBe(false);
  const shot = await picture(page);
  expect(await cubePixels(page, shot)).toBeGreaterThan(1000);
  return { initial, moved, shot };
}

test("the canvas still shows the cube after zooming as far as possible", async ({
  page,
}) => {
  test.skip(isTouch(), "uses the mouse wheel");
  await page.goto("/en/");
  await ready(page);
  await page.locator("canvas").hover();
  for (const direction of [-1, 1]) {
    const before = await camera(page);
    // The same way as 60 notches of the wheel, in a fifth of the frames.
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, direction * 500);
    await expect
      .poll(async () =>
        distance((await camera(page)).position, before.position),
      )
      .toBeGreaterThan(0.5);
    const shot = await picture(page);
    expect(await cubePixels(page, shot)).toBeGreaterThan(1000);
  }
});

test("one canvas and its camera survive 20 page and language changes", async ({
  page,
}) => {
  test.setTimeout(120_000); // Forty pictures of the stage, each drawn without a graphics chip.
  const { moved, shot } = await startAndMove(page, "/ru/");

  let current: Route = { lang: "ru", where: "home" };
  const visited: Route[] = [current];
  let confirmed = 0;

  const expectRoute = async (route: Route, previous: Route) => {
    // A step that does nothing leaves the URL unchanged, so it cannot count.
    expect(path(route)).not.toBe(path(previous));
    await expect(page).toHaveURL(path(route));
    await expect(page.locator("html")).toHaveAttribute("lang", route.lang);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      words[route.lang].h1[route.where],
    );
    await expect(page.locator("canvas")).toHaveCount(1);
    expect(
      await page.evaluate(
        () =>
          (document.querySelector("canvas") as unknown as { __mark: string })
            .__mark,
      ),
    ).toBe("same-canvas");
    expectSameCamera(await camera(page), moved);
    await expect(
      page.getByRole("region", { name: words[route.lang].region }),
    ).toBeVisible();
    await expect
      .poll(async () => (await picture(page)).equals(shot))
      .toBe(true);
    confirmed++;
  };

  const link = async (to: Route) => {
    const previous = current;
    const name =
      to.lang !== previous.lang
        ? words[to.lang].name
        : words[to.lang][to.where];
    await press(page.getByRole("link", { name, exact: true }));
    current = to;
    visited.push(to);
    await expectRoute(to, previous);
  };
  const other = (): Lang => (current.lang === "ru" ? "en" : "ru");

  // Ten link changes: pages and language switches. The language link keeps the page.
  await link({ lang: "ru", where: "about" });
  await link({ lang: other(), where: current.where });
  await link({ lang: current.lang, where: "home" });
  await link({ lang: other(), where: current.where });
  await link({ lang: current.lang, where: "about" });
  await link({ lang: other(), where: current.where });
  await link({ lang: current.lang, where: "home" });
  await link({ lang: current.lang, where: "about" });
  await link({ lang: other(), where: current.where });
  await link({ lang: current.lang, where: "home" });
  expect(visited.map(path)).toEqual([
    "/ru/",
    "/ru/about/",
    "/en/about/",
    "/en/",
    "/ru/",
    "/ru/about/",
    "/en/about/",
    "/en/",
    "/en/about/",
    "/ru/about/",
    "/ru/",
  ]);

  // Five steps back, then five forward, each to an exact known route.
  let at = visited.length - 1;
  for (let i = 0; i < 5; i++) {
    const previous = visited[at] as Route;
    at--;
    await page.goBack();
    current = visited[at] as Route;
    await expectRoute(current, previous);
  }
  for (let i = 0; i < 5; i++) {
    const previous = visited[at] as Route;
    at++;
    await page.goForward();
    current = visited[at] as Route;
    await expectRoute(current, previous);
  }
  expect(confirmed).toBe(20);
});

test("a page change never shows the titles of two pages at once", async ({
  page,
}) => {
  await page.goto("/ru/");
  await ready(page);
  // Looks after every change of the page, also in the moment between two drawn frames.
  await page.evaluate(() => {
    const seen = window as unknown as { __titles: number };
    seen.__titles = 0;
    new MutationObserver(() => {
      const shown = [...document.querySelectorAll("h1")].filter((h) =>
        h.checkVisibility(),
      );
      seen.__titles = Math.max(seen.__titles, shown.length);
    }).observe(document, { childList: true, subtree: true, attributes: true });
  });
  for (const where of ["about", "home", "about"] as const) {
    await press(page.getByRole("link", { name: words.ru[where], exact: true }));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      words.ru.h1[where],
    );
  }
  expect(
    await page.evaluate(
      () => (window as unknown as { __titles: number }).__titles,
    ),
  ).toBe(1);
});

test("context loss: the view comes back by itself with the same camera", async ({
  page,
}) => {
  const { moved, shot } = await startAndMove(page, "/en/");
  const viewer = () =>
    page.evaluate(
      () =>
        (window as unknown as { __viewer: { loseContext(): void } }).__viewer,
    );
  void viewer;
  await page.evaluate(() =>
    (
      window as unknown as { __viewer: { loseContext(): void } }
    ).__viewer.loseContext(),
  );
  await expect(page.getByText(words.en.lost)).toBeVisible();
  await page.evaluate(() =>
    (
      window as unknown as { __viewer: { restoreContext(): void } }
    ).__viewer.restoreContext(),
  );
  await expect(page.getByText(words.en.lost)).toBeHidden();
  expectSameCamera(await camera(page), moved);
  // The test asks for no render: the app must redraw by itself.
  await expect.poll(async () => (await picture(page)).equals(shot)).toBe(true);
});

test("context loss during a page change: the view comes back by itself", async ({
  page,
}) => {
  const { moved, shot } = await startAndMove(page, "/ru/");
  await page.evaluate(() =>
    (
      window as unknown as { __viewer: { loseContext(): void } }
    ).__viewer.loseContext(),
  );
  await expect(page.getByText(words.ru.lost)).toBeVisible();
  await press(page.getByRole("link", { name: words.ru.about, exact: true }));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    words.ru.about,
  );
  await page.evaluate(() =>
    (
      window as unknown as { __viewer: { restoreContext(): void } }
    ).__viewer.restoreContext(),
  );
  await expect(page.getByText(words.ru.lost)).toBeHidden();
  expectSameCamera(await camera(page), moved);
  await expect.poll(async () => (await picture(page)).equals(shot)).toBe(true);
  expect(
    await page.evaluate(
      () =>
        (document.querySelector("canvas") as unknown as { __mark: string })
          .__mark,
    ),
  ).toBe("same-canvas");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const lang of ["ru", "en"] as const) {
    test(`canvas fallback: the ${lang} page still shows its text and a plain message`, async ({
      page,
    }) => {
      await page.goto(`/${lang}/`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        words[lang].h1.home,
      );
      // Playwright's text search skips <noscript>, so use CSS selectors.
      await expect(
        page.locator("noscript p", { hasText: words[lang].noJs }),
      ).toBeVisible();
      // The navigation, both language links, the page's text, the AI-review notice and the credits are all there, once.
      const html = await page.content();
      for (const href of [
        `/${lang}/about/`,
        `/${lang}/credits/`,
        "/ru/",
        "/en/",
      ])
        expect(html, href).toContain(`href="${href}"`);
      await expect(page.locator("nav a")).toHaveCount(4);
      await expect(page.locator("main#main p")).toHaveCount(1);
      await expect(page.locator(".foot p")).toHaveCount(2);
      await expect(page.locator(".foot a")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
    });
  }
});

// Each case removes WebGL 2 in a different way. WebGL 1 stays available.
const noWebgl2 = {
  "WebGL 2 missing for every canvas": () => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (type === "webgl2") return null;
      return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof orig;
  },
  "renderer creation fails after the capability probe passes": () => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (type === "webgl2" && this.isConnected) return null;
      return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof orig;
  },
};
for (const [name, patch] of Object.entries(noWebgl2)) {
  for (const lang of ["ru", "en"] as const) {
    test(`canvas fallback: ${lang} page with ${name} shows its text and a plain message`, async ({
      page,
    }) => {
      await page.addInitScript(patch);
      await page.goto(`/${lang}/`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        words[lang].h1.home,
      );
      await expect(page.getByText(words[lang].noWebgl)).toBeVisible();
      // Loading, failure and no WebGL exclude each other: no progress, and only one message in the stage.
      await expect(page.locator(".oi-progress")).toHaveCount(0);
      await expect(page.locator(".stage-note")).toHaveCount(1);
      await expect(page.locator(".stage-note")).toHaveText(words[lang].noWebgl);
    });
  }
}
