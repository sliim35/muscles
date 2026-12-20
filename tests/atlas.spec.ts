import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import muscles from "../src/data/muscles.json" with { type: "json" };
import { picture } from "./picture";

// The Atlas screen, from the learner's side. Nothing here names a mesh or a muscle by hand: the list, the names and
// the shapes come from src/data/muscles.json and public/models/manifest.json.

interface Cam {
  id: string;
  position: number[];
  target: number[];
  view: number[];
  projection: number[];
  width: number;
  height: number;
}
interface Mesh {
  id: string;
  layer: string;
  muscleId?: string;
  bounds: { min: number[]; max: number[] };
}
const manifest = JSON.parse(
  readFileSync(join(process.cwd(), "public/models/manifest.json"), "utf8"),
) as {
  muscles: { id: string; state: string; coverage?: string }[];
  meshes: Mesh[];
};
type Lang = "ru" | "en";
const names = new Map(
  (muscles as { id: string; names: Record<Lang, { text: string }> }[]).map(
    (m) => [m.id, { ru: m.names.ru.text, en: m.names.en.text }],
  ),
);
// The list in the order of the screen: the manifest's muscles.
const list = manifest.muscles.map((m) => ({
  id: m.id,
  shaped: m.state !== "missing",
}));
const nameOf = (id: string, lang: Lang) => names.get(id)?.[lang] as string;
const words = {
  ru: {
    region: "Плечо и рука",
    selected: "Выбрана мышца: ",
    noShape: "У этой мышцы пока нет 3D-формы.",
  },
  en: {
    region: "Shoulder and arm",
    selected: "Selected muscle: ",
    noShape: "This muscle has no 3D shape yet.",
  },
} as const;
const views = [
  { key: "1", ru: "Спереди", en: "Front", azimuth: 0 },
  { key: "2", ru: "Сзади", en: "Back", azimuth: Math.PI },
  { key: "3", ru: "Слева", en: "Left", azimuth: Math.PI / 2 },
  { key: "4", ru: "Справа", en: "Right", azimuth: -Math.PI / 2 },
] as const;

const isTouch = () => Boolean(test.info().project.use.hasTouch);

type Api = {
  camera(): Cam;
  frames(): number;
  loaded(): boolean;
  moving(): boolean;
  visibleMuscles(): string[];
};
const api = <T>(page: Page, fn: (v: Api) => T) =>
  page.evaluate(`(${fn.toString()})(window.__viewer)`) as Promise<T>;
const camera = (page: Page) => api(page, (v) => v.camera());
const frames = (page: Page) => api(page, (v) => v.frames());
const visible = (page: Page) => api(page, (v) => v.visibleMuscles());
/** The muscles whose meshes are really switched on in the scene, not the state the app intends. */
const drawn = (page: Page) =>
  api(page, (v) =>
    (v as unknown as { drawnMuscles(): string[] }).drawnMuscles(),
  );

async function open(page: Page, lang: Lang, reduced = false) {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/${lang}/`);
  await page.waitForFunction(() =>
    (
      window as unknown as { __viewer?: { loaded(): boolean } }
    ).__viewer?.loaded(),
  );
  await settle(page);
}

/** Waits until the camera has stopped and no frame is drawn any more. */
async function settle(page: Page) {
  await expect
    .poll(
      async () => {
        const a = await frames(page);
        await page.waitForTimeout(250);
        const moving = await api(page, (v) => v.moving());
        return !moving && a === (await frames(page));
      },
      { timeout: 15_000 },
    )
    .toBe(true);
}

const press = (page: Page, key: string) => page.keyboard.press(key);

/** Pixels of the chosen muscle: bright and warm. The rest of the stage is dark brown and grey. */
const redPixels = (page: Page, shot: Buffer) =>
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
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      if (r > 120 && r > 1.5 * g) red++;
    }
    return red;
  }, shot.toString("base64"));

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
// Two regions take turns; the one with the words is the one that counts.
const announced = (page: Page) =>
  page.locator("[data-announce]").filter({ hasText: /\S/ });

// ---------------------------------------------------------------------------------------------------------------
// Test document: loads the model files itself with three.js and finds, with its own rays, which muscle is under
// each point of the stage. The app's picking is not involved, so it is checked against the geometry of the files.

const three = join(process.cwd(), "node_modules/three");
const types: Record<string, string> = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
};
async function openTestDocument(page: Page) {
  await page.route("**/__test/page.html", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/__test/three/build/three.module.js","three/addons/":"/__test/three/examples/jsm/"}}</script>`,
    }),
  );
  await page.route("**/__test/three/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace(
      "/__test/three/",
      "",
    );
    route.fulfill({
      contentType: types[extname(path)] ?? "application/octet-stream",
      body: readFileSync(join(three, path)),
    });
  });
  await page.goto("/__test/page.html");
  await page.evaluate(async () => {
    const base = "/__test/three/";
    const THREE = await import(
      /* @vite-ignore */ `${base}build/three.module.js`
    );
    const { GLTFLoader } = await import(
      /* @vite-ignore */ `${base}examples/jsm/loaders/GLTFLoader.js`
    );
    const { MeshoptDecoder } = await import(
      /* @vite-ignore */ `${base}examples/jsm/libs/meshopt_decoder.module.js`
    );
    const m = await (await fetch("/models/manifest.json")).json();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const meshes: unknown[] = [];
    for (const f of m.files) {
      if (!["muscles", "bones", "context"].includes(f.layer)) continue;
      const g = await loader.loadAsync(`/models/${f.path}`);
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(
        (n: { isMesh?: boolean; userData: Record<string, unknown> }) => {
          if (n.isMesh) {
            n.userData.layer = f.layer;
            meshes.push(n);
          }
        },
      );
    }
    Object.assign(window, { THREE, meshes });
  });
}

interface Probe {
  x: number;
  y: number;
  /** A muscle id, "bone" or "none". */
  what: string;
}

/** What is under each point (pixels of the canvas), by the test's own rays through the app's camera. */
async function underPoints(
  page: Page,
  cam: Cam,
  points: { x: number; y: number }[],
): Promise<Probe[]> {
  return page.evaluate(
    ({ cam, points }) => {
      // biome-ignore lint/suspicious/noExplicitAny: three.js runs in the browser as a module this file cannot import
      const w = window as unknown as Record<string, any>;
      const THREE = w.THREE;
      const c = new THREE.PerspectiveCamera();
      c.matrixWorldInverse.fromArray(cam.view);
      c.matrixWorld.copy(c.matrixWorldInverse).invert();
      c.projectionMatrix.fromArray(cam.projection);
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      const ray = new THREE.Raycaster();
      return points.map((p: { x: number; y: number }) => {
        ray.setFromCamera(
          new THREE.Vector2(
            (p.x / cam.width) * 2 - 1,
            -((p.y / cam.height) * 2 - 1),
          ),
          c,
        );
        const hit = ray.intersectObjects(w.meshes, false)[0];
        const what = !hit
          ? "none"
          : hit.object.userData.layer === "muscles"
            ? hit.object.userData.muscleId
            : "bone";
        return { ...p, what };
      });
    },
    { cam, points },
  );
}

/** The four standard views, their cameras, and what lies under a grid of points of each (read in a test document). */
async function scan(page: Page, doc: Page, box: { x: number; y: number }) {
  const perView: { key: string; cam: Cam; probes: Probe[] }[] = [];
  for (const v of views) {
    await press(page, "Escape");
    await press(page, v.key);
    await settle(page);
    const cam = await camera(page);
    const grid: { x: number; y: number }[] = [];
    const step = isTouch() ? 4 : 9;
    for (let y = 6; y < cam.height; y += step)
      for (let x = 6; x < cam.width; x += step) grid.push({ x, y });
    // Only points that reach the canvas: no text, button or list lies over them.
    const reach = await page.evaluate(
      ({ grid, left, top }) => {
        const c = document.querySelector("canvas");
        return grid.map(
          (p) => document.elementFromPoint(left + p.x, top + p.y) === c,
        );
      },
      { grid, left: box.x, top: box.y },
    );
    const free = grid.filter((_, i) => reach[i]);
    const first = await underPoints(doc, cam, free);
    // A point counts only if four neighbours 4 px away are under the same thing: edges are left out.
    const gap = isTouch() ? 2 : 4;
    const around = await underPoints(
      doc,
      cam,
      first.flatMap((p) => [
        { x: p.x - gap, y: p.y },
        { x: p.x + gap, y: p.y },
        { x: p.x, y: p.y - gap },
        { x: p.x, y: p.y + gap },
      ]),
    );
    const stable = first.filter((p, i) =>
      around.slice(i * 4, i * 4 + 4).every((q) => q.what === p.what),
    );
    perView.push({ key: v.key, cam, probes: stable });
  }

  return perView;
}

test.describe("select", () => {
  test("a scripted learner clicks 50 different points and gets the expected muscle 50 times", async ({
    page,
    context,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    test.setTimeout(300_000);
    const lang: Lang = "en";
    await open(page, lang, true);
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    const doc = await context.newPage();
    await openTestDocument(doc);
    const perView = await scan(page, doc, box);

    // Fifty different points, all on muscle: first one for each muscle that any view shows, then more points of the
    // same muscles, spread over the views. No point is used twice, and none is bone or space.
    const isMuscle = (p: Probe) => p.what !== "bone" && p.what !== "none";
    const chosen: { key: string; probe: Probe }[] = [];
    const used = new Set<string>();
    for (const v of perView)
      for (const p of v.probes) {
        if (!isMuscle(p) || used.has(p.what)) continue;
        chosen.push({ key: v.key, probe: p });
        used.add(p.what);
      }
    const different = used.size;
    for (const stride of [23, 7, 1])
      for (const v of perView)
        for (const p of v.probes
          .filter(isMuscle)
          .filter((_, i) => i % stride === 0)) {
          if (chosen.length >= 50) break;
          if (!chosen.some((c) => c.probe === p))
            chosen.push({ key: v.key, probe: p });
        }
    expect(chosen.length).toBe(50);
    const places = new Set(
      chosen.map((c) => `${c.key}:${c.probe.x}:${c.probe.y}`),
    );
    expect(places.size).toBe(50);
    expect(chosen.every((c) => isMuscle(c.probe))).toBe(true);
    // Deep muscles lie under others in all four plain views, so not all 40 can be clicked without hiding something.
    expect(different).toBeGreaterThanOrEqual(20);
    test.info().annotations.push({
      type: "points",
      description: `50 points, ${different} different muscles in the views`,
    });

    let right = 0;
    for (const { key, probe } of chosen) {
      await press(page, "Escape");
      await press(page, key);
      await settle(page);
      await expect(heading(page)).toHaveText(words[lang].region);
      await page.mouse.click(box.x + probe.x, box.y + probe.y);
      await expect(heading(page)).toHaveText(nameOf(probe.what, lang));
      right++;
    }
    expect(right).toBe(50);
    await doc.close();
  });

  test("a click on bone or on empty space chooses nothing, and neither does another button or a drag that comes back", async ({
    page,
    context,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    test.setTimeout(120_000);
    const lang: Lang = "en";
    await open(page, lang, true);
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    const doc = await context.newPage();
    await openTestDocument(doc);
    const perView = await scan(page, doc, box);
    for (const what of ["bone", "none"]) {
      const points: { key: string; probe: Probe }[] = [];
      for (const v of perView)
        for (const p of v.probes
          .filter((q) => q.what === what)
          .filter((_, i) => i % 40 === 0)
          .slice(0, 3))
          points.push({ key: v.key, probe: p });
      expect(points.length, what).toBeGreaterThanOrEqual(3);
      for (const { key, probe } of points) {
        await press(page, "Escape");
        await press(page, key);
        await settle(page);
        await page.mouse.click(box.x + probe.x, box.y + probe.y);
        await page.waitForTimeout(150);
        await expect(heading(page)).toHaveText(words[lang].region);
      }
    }
    // A point that does select a muscle with a plain click does not select it with another button, nor after a drag
    // that comes back to where it started.
    const front = perView[0];
    const target = front?.probes.find((p) => p.what.startsWith("ta2-"));
    if (!front || !target) throw new Error("no muscle point in the front view");
    const x = box.x + target.x;
    const y = box.y + target.y;
    await press(page, "Escape");
    await press(page, "Digit1");
    await settle(page);
    await page.mouse.click(x, y, { button: "right" });
    await page.waitForTimeout(150);
    await expect(heading(page)).toHaveText(words[lang].region);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 10, { steps: 4 });
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(150);
    await expect(heading(page)).toHaveText(words[lang].region);
    await settle(page);
    await page.mouse.click(x, y);
    await expect(heading(page)).toHaveText(nameOf(target.what, lang));
    await doc.close();
  });
});

test.describe("keyboard", () => {
  for (const lang of ["ru", "en"] as const) {
    test(`keyboard: a muscle picked from the list in ${lang} is lit and its name is announced`, async ({
      page,
    }) => {
      test.skip(isTouch(), "uses the keyboard");
      await open(page, lang, true);
      const before = await redPixels(page, await picture(page));
      expect(before).toBeLessThan(200);

      await press(page, "Slash");
      await expect(page.getByRole("combobox")).toBeFocused();
      await expect(page.getByRole("listbox")).toBeVisible();
      // The list shows all of them. Down once, then Enter: the second muscle.
      await press(page, "ArrowDown");
      const second = list[1]?.id as string;
      await expect(
        page.getByRole("option", { selected: true }),
      ).toHaveAccessibleName(new RegExp(`^${nameOf(second, lang)}`));
      await press(page, "Enter");

      await expect(heading(page)).toHaveText(nameOf(second, lang));
      await expect(announced(page)).toHaveText(
        `${words[lang].selected}${nameOf(second, lang)}.`,
      );
      await expect(heading(page)).toBeFocused();
      await settle(page);
      // The highlight is there with no help from isolation: the chosen muscle is red on the picture of the model.
      const lit = await redPixels(page, await picture(page));
      expect(lit - before).toBeGreaterThan(100);
      // The announcement lives in a polite status region.
      await expect(announced(page)).toHaveAttribute("role", "status");
      await expect(announced(page)).toHaveAttribute("aria-live", "polite");
      expect(await visible(page)).toContain(second);
    });
  }

  test("keyboard: typing a start of any of the three names finds the muscle", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the keyboard");
    await open(page, "en", true);
    const id = list.find((m) => m.shaped)?.id as string;
    const latin = (
      muscles as { id: string; names: { la: { text: string } } }[]
    ).find((m) => m.id === id)?.names.la.text as string;
    for (const typed of [
      nameOf(id, "ru").slice(0, 6),
      nameOf(id, "en").slice(0, 6),
      latin.slice(0, 9),
    ]) {
      const search = page.getByRole("combobox");
      await search.fill("");
      await press(page, "Slash");
      await page.keyboard.type(typed);
      await expect(page.getByRole("option").first()).toHaveAccessibleName(
        new RegExp(nameOf(id, "en")),
      );
      await search.fill("");
      await search.blur();
    }
  });

  for (const lang of ["ru", "en"] as const) {
    test(`keyboard: a muscle with no 3D shape is shown as missing, not as an error (${lang})`, async ({
      page,
    }) => {
      test.skip(isTouch(), "uses the keyboard");
      const missing = list.filter((m) => !m.shaped);
      expect(missing.length).toBe(2);
      await open(page, lang, true);
      for (const m of missing) {
        await press(page, "Slash");
        await page.keyboard.type(nameOf(m.id, lang));
        await press(page, "Enter");
        await expect(heading(page)).toHaveText(nameOf(m.id, lang));
        await expect(page.getByText(words[lang].noShape)).toBeVisible();
        await settle(page);
        expect(
          await redPixels(page, await page.locator("canvas").screenshot()),
        ).toBeLessThan(200);
        await press(page, "Escape");
      }
    });
  }

  test("keyboard: next and previous walk the whole list, and every muscle with a shape is framed between 8% and 60% of the stage height", async ({
    page,
  }) => {
    test.skip(isTouch(), "same camera maths on both");
    test.setTimeout(180_000);
    await open(page, "en", true);
    const mul = (M: number[], v: number[]) =>
      [0, 1, 2, 3].map(
        (i) =>
          (M[i] as number) * (v[0] as number) +
          (M[4 + i] as number) * (v[1] as number) +
          (M[8 + i] as number) * (v[2] as number) +
          (M[12 + i] as number) * (v[3] as number),
      );
    const fills: { id: string; fill: number }[] = [];
    for (const m of list) {
      await press(page, "KeyN");
      await expect(heading(page)).toHaveText(nameOf(m.id, "en"));
      await settle(page);
      if (!m.shaped) continue;
      const cam = await camera(page);
      const own = manifest.meshes.filter(
        (x) => x.layer === "muscles" && x.muscleId === m.id,
      );
      const xs: number[] = [];
      const ys: number[] = [];
      for (const mesh of own)
        for (const x of [0, 1])
          for (const y of [0, 1])
            for (const z of [0, 1]) {
              const at = (i: number, h: number) =>
                (h ? mesh.bounds.max : mesh.bounds.min)[i] as number;
              const q = mul(
                cam.projection,
                mul(cam.view, [at(0, x), at(1, y), at(2, z), 1]),
              );
              xs.push(
                (((q[0] as number) / (q[3] as number) + 1) / 2) * cam.width,
              );
              ys.push(
                ((1 - (q[1] as number) / (q[3] as number)) / 2) * cam.height,
              );
            }
      const w = Math.max(...xs) - Math.min(...xs);
      const h = Math.max(...ys) - Math.min(...ys);
      fills.push({ id: m.id, fill: Math.max(w, h) / cam.height });
    }
    expect(fills.length).toBe(list.filter((m) => m.shaped).length);
    // A big muscle fills 44% of the height; a small one is not shown closer than 0.7 m, and a long one is held to the
    // free width between the text and the view controls, so some stand smaller. None is tiny and none overflows.
    const bad = fills.filter((f) => f.fill < 0.08 || f.fill > 0.6);
    expect(bad, JSON.stringify(bad)).toEqual([]);
    test.info().annotations.push({
      type: "fill",
      description: `${Math.min(...fills.map((f) => f.fill)).toFixed(2)} to ${Math.max(...fills.map((f) => f.fill)).toFixed(2)} of the stage height`,
    });
    await press(page, "KeyP");
    await expect(heading(page)).toHaveText(
      nameOf(list[list.length - 2]?.id as string, "en"),
    );
  });

  test("keyboard: hiding and isolating a muscle, and bringing everything back", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the keyboard");
    await open(page, "en", true);
    const all = (await drawn(page)).length;
    expect(all).toBe(list.filter((m) => m.shaped).length);
    await press(page, "KeyN");
    const one = list[0]?.id as string;
    await settle(page);
    const before = await picture(page);
    await press(page, "KeyH");
    await expect.poll(async () => (await drawn(page)).length).toBe(all - 1);
    // The picture itself changes: the muscle is gone from what is drawn, not only from a list.
    await settle(page);
    expect((await picture(page)).equals(before)).toBe(false);
    expect(await drawn(page)).not.toContain(one);
    await expect(announced(page)).toContainText(nameOf(one, "en"));
    await page.getByRole("button", { name: "Only this muscle" }).click();
    await expect.poll(async () => (await drawn(page)).length).toBe(1);
    await page.getByRole("button", { name: "Bring everything back" }).click();
    await expect.poll(async () => (await drawn(page)).length).toBe(all);
    // A hidden muscle picked from the list comes back.
    await press(page, "KeyH");
    await expect.poll(async () => (await drawn(page)).length).toBe(all - 1);
    await press(page, "Slash");
    await page.keyboard.type(nameOf(one, "en"));
    await press(page, "Enter");
    await expect.poll(async () => (await drawn(page)).length).toBe(all);
  });
});

test.describe("keyboard rules", () => {
  test("keyboard: + and - zoom by key code and by button, within the limits; hiding and isolating always leave something to see", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the keyboard");
    await open(page, "en", true);
    const distance = async () => {
      const c = await camera(page);
      return Math.hypot(
        ...c.position.map((v: number, i: number) => v - (c.target[i] ?? 0)),
      );
    };
    // Each key and each button on its own: the distance changes by the same factor in the right direction.
    const factor = async (act: () => Promise<unknown>) => {
      await settle(page);
      const before = await distance();
      await act();
      await settle(page);
      return (await distance()) / before;
    };
    const near = (value: number, expected: number) =>
      expect(Math.abs(value - expected)).toBeLessThan(0.02);
    near(await factor(() => press(page, "Equal")), 0.8);
    near(await factor(() => press(page, "NumpadAdd")), 0.8);
    near(await factor(() => press(page, "Minus")), 1.25);
    near(await factor(() => press(page, "NumpadSubtract")), 1.25);
    near(
      await factor(() => page.getByRole("button", { name: "Zoom in" }).click()),
      0.8,
    );
    near(
      await factor(() =>
        page.getByRole("button", { name: "Zoom out" }).click(),
      ),
      1.25,
    );
    for (const name of ["Zoom in", "Zoom out"]) {
      const box = await page.getByRole("button", { name }).boundingBox();
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
    // The limits are reached, not only respected, and more input cannot pass them.
    for (let i = 0; i < 40; i++) await press(page, "Equal");
    await settle(page);
    expect(Math.abs((await distance()) - 0.12)).toBeLessThan(1e-3);
    await press(page, "Equal");
    await settle(page);
    expect(Math.abs((await distance()) - 0.12)).toBeLessThan(1e-3);
    for (let i = 0; i < 60; i++) await press(page, "Minus");
    await settle(page);
    expect(Math.abs((await distance()) - 4)).toBeLessThan(1e-3);
    await press(page, "Minus");
    await settle(page);
    expect(Math.abs((await distance()) - 4)).toBeLessThan(1e-3);
    await press(page, "Digit1");
    await settle(page);

    // H on an isolated muscle leaves isolation and hides it: other muscles are on the stage.
    const all = (await drawn(page)).length;
    await press(page, "KeyN");
    await press(page, "KeyI");
    await expect.poll(async () => (await drawn(page)).length).toBe(1);
    await press(page, "KeyH");
    await expect.poll(async () => (await drawn(page)).length).toBe(all - 1);
    await expect(
      page.getByRole("button", { name: "Bring everything back" }),
    ).toBeVisible();
    // Escape goes to the whole region; hidden muscles stay hidden, and a later choice does not isolate again.
    await press(page, "KeyN");
    await press(page, "KeyI");
    await press(page, "Escape");
    await expect(heading(page)).toHaveText(words.en.region);
    await expect.poll(async () => (await drawn(page)).length).toBe(all - 1);
    // Choosing a muscle shows it, even if it was hidden; isolation does not come back by itself.
    await press(page, "KeyN");
    await expect.poll(async () => (await drawn(page)).length).toBe(all);
  });
});

test.describe("views", () => {
  const side = (c: Cam) =>
    Math.atan2(
      (c.position[0] as number) - (c.target[0] as number),
      (c.position[2] as number) - (c.target[2] as number),
    );
  const off = (c: Cam, azimuth: number) =>
    Math.abs(((side(c) - azimuth + Math.PI * 3) % (Math.PI * 2)) - Math.PI);

  for (const lang of ["ru", "en"] as const) {
    test(`views: front, back, left and right by button and by key, then reset (${lang})`, async ({
      page,
    }) => {
      test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
      test.setTimeout(120_000);
      await open(page, lang);
      const start = await camera(page);
      expect(side(start)).toBeCloseTo(0, 2);
      const shots: Buffer[] = [];
      for (const v of [views[1], views[2], views[3], views[0]]) {
        const radio = page.getByRole("radio", {
          name: new RegExp(`^${v[lang]}`),
        });
        if (isTouch()) await radio.tap();
        else await radio.click();
        await expect(radio).toHaveAttribute("aria-checked", "true");
        await settle(page);
        // The camera stands on that side: the angle is the view's, to within a degree.
        expect(off(await camera(page), v.azimuth), v[lang]).toBeLessThan(0.02);
        shots.push(await picture(page));
      }
      // Every side is a different picture, and coming back to the front gives the first one again.
      expect(new Set(shots.map((s) => s.toString("base64"))).size).toBe(4);

      if (!isTouch()) {
        for (const v of views) {
          await press(page, v.key);
          await settle(page);
          expect(off(await camera(page), v.azimuth)).toBeLessThan(0.02);
        }
      }

      // Free turning and zooming still work, and Reset brings the camera back to the front view as it was.
      const box = await page.locator("canvas").boundingBox();
      if (!box) throw new Error("no canvas");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(
        box.x + box.width / 2 + 90,
        box.y + box.height / 2 + 30,
        { steps: 8 },
      );
      await page.mouse.up();
      await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
      await settle(page);
      expect(Math.abs(side(await camera(page)))).toBeGreaterThan(0.1);
      await page
        .getByRole("button", {
          name: new RegExp(lang === "ru" ? "Сбросить вид" : "Reset view"),
        })
        .click();
      await settle(page);
      const back = await camera(page);
      for (let i = 0; i < 3; i++) {
        expect(back.position[i] as number).toBeCloseTo(
          start.position[i] as number,
          2,
        );
        expect(back.target[i] as number).toBeCloseTo(
          start.target[i] as number,
          2,
        );
      }
    });
  }

  test("views: frames are drawn only while something changes, and nothing turns by itself", async ({
    page,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    await open(page, "en");
    const a = await camera(page);
    const n = await frames(page);
    await page.waitForTimeout(1500);
    expect(await frames(page)).toBe(n);
    expect(await camera(page)).toEqual(a);
  });

  test("views: with reduced motion a view is reached at once; otherwise a move can be interrupted", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the mouse");
    await open(page, "en", true);
    await press(page, "Digit2");
    expect(off(await camera(page), Math.PI)).toBeLessThan(0.02);

    // Where "next muscle" ends when nothing interrupts it (reduced motion goes there at once).
    await press(page, "KeyN");
    await settle(page);
    const destination = (await camera(page)).position as number[];

    const slow = await page.context().newPage();
    await slow.goto("/en/");
    await slow.waitForFunction(() =>
      (
        window as unknown as { __viewer?: { loaded(): boolean } }
      ).__viewer?.loaded(),
    );
    await slow.keyboard.press("KeyN");
    expect(await api(slow, (v) => v.moving())).toBe(true);
    // A press alone does not take the camera: the move goes on. A real drag takes it, and it stops where it is.
    const box = await slow.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    await slow.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85);
    await slow.mouse.down();
    await slow.mouse.move(
      box.x + box.width * 0.5 + 40,
      box.y + box.height * 0.85,
      {
        steps: 4,
      },
    );
    await slow.mouse.up();
    await expect.poll(() => api(slow, (v) => v.moving())).toBe(false);
    const stopped = (await camera(slow)).position as number[];
    const apart = Math.hypot(
      ...stopped.map((v, i) => v - (destination[i] ?? 0)),
    );
    expect(
      apart,
      "the interrupted camera stays away from the destination",
    ).toBeGreaterThan(0.02);
    await slow.close();
  });
});

test.describe("screen", () => {
  for (const lang of ["ru", "en"] as const) {
    test(`the screen says that only the shoulder and arm are ready, and credits the model (${lang})`, async ({
      page,
    }) => {
      test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
      await open(page, lang);
      await expect(heading(page)).toHaveText(words[lang].region);
      await expect(
        page.getByText(
          lang === "ru"
            ? "Пока готовы только плечо и рука."
            : "Only the shoulder and arm are ready so far.",
        ),
      ).toBeVisible();
      const credit = page.getByRole("link", {
        name: /Z-Anatomy \/ BodyParts3D, CC BY-SA 4.0/,
      });
      await expect(credit).toBeVisible();
      await expect(credit).toHaveAttribute("href", /credits\//);
      await expect(
        page.getByText(
          lang === "ru"
            ? "Содержание проверил ИИ, а не врач."
            : "Checked by AI, not by a medical professional.",
        ),
      ).toBeVisible();
      await expect(
        page.getByRole("link", {
          name: lang === "ru" ? "Сообщить об ошибке" : "Report an error",
        }),
      ).toBeVisible();
    });
  }

  test("a chosen muscle leaves the AI notice and the credit on the screen without scrolling", async ({
    page,
  }) => {
    test.skip(isTouch(), "desktop layout");
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "ru", true);
    await press(page, "KeyN");
    for (const name of [/Содержание проверил ИИ/, /Z-Anatomy \/ BodyParts3D/]) {
      const box = await page.getByText(name).boundingBox();
      expect((box?.y ?? 9999) + (box?.height ?? 0)).toBeLessThanOrEqual(900);
    }
  });

  test("a chosen muscle has no detectable accessibility problems", async ({
    page,
  }) => {
    test.skip(isTouch(), "same page on both");
    await open(page, "ru", true);
    await press(page, "KeyN");
    await settle(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole("combobox").focus();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Pins, text and sizes from a wide tablet to a desktop. The phone is postponed (docs/specs/7-viewer.md).

/**
 * The worst contrast of the text in the text column against what the stage really shows behind it: the page is
 * drawn with the text hidden, and the brightest pixel under every text box is compared with the text colour.
 */
async function worstTextContrast(page: Page) {
  // Every text that stands over the canvas: the text column, the view controls with their key numbers and the hint.
  // (The name card is a solid surface with its own colours and is not on the canvas.)
  const boxes = await page.evaluate(() => {
    const rgba = (value: string) => {
      const parts = value.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
      return {
        r: parts[0] ?? 0,
        g: parts[1] ?? 0,
        b: parts[2] ?? 0,
        a: parts[3] ?? 1,
      };
    };
    const out: {
      x: number;
      y: number;
      w: number;
      h: number;
      text: string;
      group: string;
      colour: ReturnType<typeof rgba>;
    }[] = [];
    const groupOf = (el: Element) =>
      el.closest("h1")
        ? "title"
        : el.closest("kbd")
          ? "keycaps"
          : el.closest(".views-hint")
            ? "hint"
            : el.closest(".latin")
              ? "latin"
              : el.closest(".name-other")
                ? "other-language name"
                : el.closest(".foot")
                  ? "notice"
                  : el.closest(".views")
                    ? "view controls"
                    : el.closest("button")
                      ? "buttons"
                      : "text";
    // The opacity of an element and its ancestors.
    const opacityOf = (el: Element | null) => {
      let o = 1;
      for (let e = el; e; e = e.parentElement)
        o *= Number.parseFloat(getComputedStyle(e).opacity);
      return o;
    };
    const solidBehind = (el: Element | null) => {
      for (let e = el; e && e !== document.body; e = e.parentElement)
        if (
          e.matches("button, .btn, .back") &&
          rgba(getComputedStyle(e).backgroundColor).a >= 0.5
        )
          return true;
      return false;
    };
    // Every piece of visible text in the text column, the credits and the view controls, nested spans included.
    for (const root of document.querySelectorAll("main, .foot, .views")) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        const text = (n.textContent ?? "").trim();
        if (
          !el ||
          !text ||
          el.closest(".sr, [aria-hidden='true'] svg, script, style")
        )
          continue;
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none") continue;
        if (solidBehind(el)) continue; // text on a solid button
        const colour = rgba(style.color);
        colour.a *= opacityOf(el);
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects())
          if (r.width > 0 && r.height > 0)
            out.push({
              x: r.x,
              y: r.y,
              w: r.width,
              h: r.height,
              text: text.slice(0, 24),
              group: groupOf(el),
              colour,
            });
      }
    }
    return out;
  });
  // What the page should hold, by its elements: a group that is there but was not sampled is a failure.
  const expectedGroups: Record<string, string> = {
    title: "main h1",
    keycaps: ".views button kbd",
    hint: ".views-hint",
    latin: "main .latin",
    "view controls": ".views button span",
    notice: ".foot p",
  };
  const sampledGroups = new Set(boxes.map((b) => b.group));
  for (const [name, selector] of Object.entries(expectedGroups)) {
    if ((await page.locator(selector).count()) === 0) continue; // a group that this page does not have
    expect(sampledGroups.has(name), `${name} was sampled`).toBe(true);
  }
  const hidden = await page.addStyleTag({
    content:
      "main *, .foot *, .views *{color:transparent!important;text-decoration-color:transparent!important;border-color:transparent!important} main i, .views i{background:transparent!important} .pins{visibility:hidden!important}",
  });
  const shot = await page.screenshot();
  const worst = await page.evaluate(
    async ({ base64, boxes }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes]));
      const dpr = image.width / window.innerWidth;
      const context = new OffscreenCanvas(image.width, image.height).getContext(
        "2d",
      );
      if (!context) throw new Error("no 2D context");
      context.drawImage(image, 0, 0);
      const f = (v: number) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      const lum = (r: number, g: number, b: number) =>
        0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      let ratio = Number.POSITIVE_INFINITY;
      let where = "";
      const measured: Record<string, number> = {};
      for (const b of boxes) {
        const x = Math.max(0, Math.floor(b.x * dpr));
        const y = Math.max(0, Math.floor(b.y * dpr));
        const w = Math.min(image.width - x, Math.ceil(b.w * dpr));
        const h = Math.min(image.height - y, Math.ceil(b.h * dpr));
        if (w <= 0 || h <= 0) continue;
        measured[b.group] = (measured[b.group] ?? 0) + 1;
        const { data } = context.getImageData(x, y, w, h);
        let max = 0;
        for (let i = 0; i < data.length; i += 4)
          max = Math.max(
            max,
            lum(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0),
          );
        // A text colour with some transparency is taken over the brightest pixel behind it.
        const own = lum(b.colour.r, b.colour.g, b.colour.b);
        const text = b.colour.a * own + (1 - b.colour.a) * max;
        const r = (text + 0.05) / (max + 0.05);
        const contrast = Math.max(r, 1 / r);
        if (contrast < ratio) {
          ratio = contrast;
          where = b.text;
        }
      }
      return { ratio, where, measured };
    },
    { base64: shot.toString("base64"), boxes },
  );
  await hidden.evaluate((el) => (el as unknown as Element).remove());
  expect(Number.isFinite(worst.ratio), "something was measured").toBe(true);
  // A group that lies wholly below the screen (the notice at 1024x768) cannot be measured on the screenshot.
  const viewHeight = page.viewportSize()?.height ?? 0;
  const onScreen = new Set(
    boxes.filter((b) => b.y < viewHeight && b.y + b.h > 0).map((b) => b.group),
  );
  for (const g of onScreen)
    expect(worst.measured[g] ?? 0, `${g} gave measured pixels`).toBeGreaterThan(
      0,
    );
  return worst;
}

/** The meshes the test's own rays must not count: those the app has drawn faint. */
async function underWithout(
  page: Page,
  cam: Cam,
  points: { x: number; y: number }[],
  skip: string[],
) {
  return page.evaluate(
    ({ cam, points, skip }) => {
      // biome-ignore lint/suspicious/noExplicitAny: three.js runs in the browser as a module this file cannot import
      const w = window as unknown as Record<string, any>;
      const THREE = w.THREE;
      const c = new THREE.PerspectiveCamera();
      c.matrixWorldInverse.fromArray(cam.view);
      c.matrixWorld.copy(c.matrixWorldInverse).invert();
      c.projectionMatrix.fromArray(cam.projection);
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      const ray = new THREE.Raycaster();
      const live = w.meshes.filter(
        (m: { name: string }) => !skip.includes(m.name),
      );
      return points.map((p: { x: number; y: number }) => {
        ray.setFromCamera(
          new THREE.Vector2(
            (p.x / cam.width) * 2 - 1,
            -((p.y / cam.height) * 2 - 1),
          ),
          c,
        );
        const hit = ray.intersectObjects(live, false)[0];
        return !hit
          ? "none"
          : hit.object.userData.layer === "muscles"
            ? hit.object.userData.muscleId
            : "bone";
      });
    },
    { cam, points, skip },
  );
}

test.describe("pins and text", () => {
  // Russian names are the longest, so their cards need the most room; English is checked too.
  for (const lang of ["ru", "en"] as const)
    for (const size of [
      { width: 1024, height: 768 },
      { width: 1280, height: 720 },
    ])
      test(`the name card of every muscle keeps 12 px from the text column, the view controls, the header and the window edge, in ${lang} (${size.width}x${size.height})`, async ({
        page,
      }) => {
        test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
        test.setTimeout(300_000);
        await page.setViewportSize(size);
        await open(page, lang, true);
        const touching: string[] = [];
        let cards = 0;
        for (const m of list) {
          await press(page, "KeyN");
          await expect(heading(page)).toHaveText(nameOf(m.id, lang));
          await settle(page);
          if (!m.shaped) continue;
          await expect(page.locator(".pin")).toHaveAttribute("data-on", "1");
          cards++;
          const where = await page.evaluate(() => {
            const rect = (sel: string) =>
              (document.querySelector(sel) as Element).getBoundingClientRect();
            const card = rect(".pin-label");
            const gap = 12 - 0.5;
            const hit = ["main", ".views", "header"].filter((sel) => {
              const r = rect(sel);
              return (
                card.left < r.right + gap &&
                card.right > r.left - gap &&
                card.top < r.bottom + gap &&
                card.bottom > r.top - gap
              );
            });
            if (
              card.right > innerWidth - gap ||
              card.bottom > innerHeight - gap ||
              card.left < gap
            )
              hit.push("edge");
            // The line stays joined to the card: the dot's row lies within the card's height.
            const dot = rect(".pin-dot");
            const mid = dot.top + dot.height / 2;
            const joined =
              mid >= card.top - 1 - 0.5 && mid <= card.bottom + 1 + 0.5;
            const connector =
              Number.parseFloat(
                getComputedStyle(
                  document.querySelector(".pin") as Element,
                ).getPropertyValue("--up") || "0",
              ) +
              Number.parseFloat(
                getComputedStyle(
                  document.querySelector(".pin") as Element,
                ).getPropertyValue("--down") || "0",
              );
            if (!joined && connector === 0) hit.push("line cut off");
            return hit;
          });
          if (where.length) touching.push(`${nameOf(m.id, lang)}: ${where}`);
        }
        expect(cards).toBe(list.filter((m) => m.shaped).length);
        expect(touching).toEqual([]);
      });
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
  ])
    test(`every muscle with a shape, in the view chosen for it, has its pin on a visible point of that muscle, and every text over the canvas keeps 4.5:1 (${size.width}x${size.height})`, async ({
      page,
      context,
    }) => {
      test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
      test.setTimeout(500_000);
      await page.setViewportSize(size);
      await open(page, "en", true);
      const doc = await context.newPage();
      await openTestDocument(doc);
      const box = await page.locator("canvas").boundingBox();
      if (!box) throw new Error("no canvas");
      const report: string[] = [];
      for (const m of list) {
        await press(page, "KeyN");
        await expect(heading(page)).toHaveText(nameOf(m.id, "en"));
        await settle(page);
        if (!m.shaped) continue;
        const pin = page.locator(".pin");
        const dot = await page.locator(".pin-dot").boundingBox();
        if (!dot) throw new Error("no dot");
        const ghosts = await api(page, (v) =>
          (v as unknown as { ghosts(): string[] }).ghosts(),
        );
        const x = dot.x + dot.width / 2 - box.x;
        const y = dot.y + dot.height / 2 - box.y;
        expect(await pin.getAttribute("data-on"), nameOf(m.id, "en")).toBe("1");
        expect(await pin.getAttribute("data-behind"), nameOf(m.id, "en")).toBe(
          "0",
        );
        const [under] = await underWithout(
          doc,
          await camera(page),
          [{ x, y }],
          ghosts,
        );
        expect(under, `${nameOf(m.id, "en")} under its pin`).toBe(m.id);
        // The card lies inside the stage and clear of the text column.
        const card = await page.locator(".pin-label").boundingBox();
        const column = await page.locator("main").boundingBox();
        if (!card || !column) throw new Error("no card");
        expect(card.x).toBeGreaterThanOrEqual(box.x);
        expect(card.x + card.width).toBeLessThanOrEqual(box.x + box.width);
        expect(
          card.x,
          `${nameOf(m.id, "en")}: the card is clear of the text column`,
        ).toBeGreaterThanOrEqual(column.x + column.width + 4);
        // The card does not lie over the view controls.
        const views = await page.locator(".views").boundingBox();
        if (!views) throw new Error("no views");
        const apart =
          card.x + card.width <= views.x ||
          card.y + card.height <= views.y ||
          card.x >= views.x + views.width ||
          card.y >= views.y + views.height;
        expect(
          apart,
          `${nameOf(m.id, "en")}: the card is clear of the view controls`,
        ).toBe(true);
        // Text on the model
        const contrast = await worstTextContrast(page);
        expect(
          contrast.ratio,
          `${nameOf(m.id, "en")}: ${contrast.where}`,
        ).toBeGreaterThanOrEqual(4.5);
        report.push(`${m.id}${ghosts.length ? " (covered)" : ""}`);
      }
      test.info().annotations.push({
        type: "pins",
        description: `${report.length} muscles checked; ${report.filter((r) => r.includes("covered")).length} needed faint covers`,
      });
      await doc.close();
    });
});

test.describe("named view and the camera", () => {
  const side = (c: Cam) =>
    Math.atan2(
      (c.position[0] as number) - (c.target[0] as number),
      (c.position[2] as number) - (c.target[2] as number),
    );
  const nearBack = (c: Cam) => Math.abs(Math.abs(side(c)) - Math.PI) < 0.02;

  test("a click without a turn keeps the named side, and Escape during a move ends at the named side", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the mouse");
    await open(page, "en");
    const back = page.getByRole("radio", { name: /^Back/ });
    await press(page, "Digit2");
    await settle(page);
    await expect(back).toHaveAttribute("aria-checked", "true");
    // A press and a release on the model, with no movement, do not turn it.
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.9);
    await page.mouse.down();
    await page.mouse.up();
    await settle(page);
    await expect(back).toHaveAttribute("aria-checked", "true");

    // Escape while the camera is still on its way to the back ends at the back, not at the angle it had reached.
    await press(page, "Digit1");
    await settle(page);
    await press(page, "Digit2");
    await expect.poll(() => api(page, (v) => v.moving())).toBe(true);
    await page.waitForTimeout(80);
    await press(page, "Escape");
    await settle(page);
    expect(nearBack(await camera(page))).toBe(true);
    await expect(back).toHaveAttribute("aria-checked", "true");
  });
});

test.describe("pin after a change of what is visible", () => {
  test("isolating a muscle and bringing the others back, with the camera standing still, leaves the pin on a visible point of that muscle", async ({
    page,
    context,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    test.setTimeout(300_000);
    await open(page, "en", true);
    const doc = await context.newPage();
    await openTestDocument(doc);
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    const wrong: string[] = [];
    const searches = () =>
      api(
        page,
        (v) =>
          (v as unknown as { stats(): { pinSearches: number } }).stats()
            .pinSearches,
      );
    let every = 0;
    for (const m of list) {
      await press(page, "KeyN");
      await expect(heading(page)).toHaveText(nameOf(m.id, "en"));
      if (!m.shaped || every++ % 7 !== 0) continue;
      await settle(page);
      const n0 = await searches();
      await press(page, "KeyI");
      await settle(page);
      // Every change of what is visible starts a new search for the pin, though the camera stands still.
      expect(
        await searches(),
        `${nameOf(m.id, "en")}: isolating`,
      ).toBeGreaterThan(n0);
      const n1 = await searches();
      await press(page, "KeyI");
      await expect
        .poll(async () => (await visible(page)).length)
        .toBeGreaterThan(1);
      await settle(page);
      expect(
        await searches(),
        `${nameOf(m.id, "en")}: bringing back`,
      ).toBeGreaterThan(n1);
      const dot = await page.locator(".pin-dot").boundingBox();
      if (!dot) throw new Error("no dot");
      const ghosts = await api(page, (v) =>
        (v as unknown as { ghosts(): string[] }).ghosts(),
      );
      const [under] = await underWithout(
        doc,
        await camera(page),
        [
          {
            x: dot.x + dot.width / 2 - box.x,
            y: dot.y + dot.height / 2 - box.y,
          },
        ],
        ghosts,
      );
      if (under !== m.id) wrong.push(`${nameOf(m.id, "en")} (under: ${under})`);
    }
    expect(wrong).toEqual([]);
    await doc.close();
  });
});

const sizes = [
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
  { width: 1366, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

test.describe("sizes from a wide tablet to a desktop", () => {
  test("at every size the model is beside the text, the pin is on the muscle, the text keeps 4.5:1 and targets are 44 px", async ({
    page,
    context,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    test.setTimeout(300_000);
    const doc = await context.newPage();
    await openTestDocument(doc);
    for (const size of sizes) {
      await page.setViewportSize(size);
      await open(page, "en", true);
      const label = `${size.width}x${size.height}`;
      await press(page, "KeyN");
      await settle(page);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        label,
      ).toBe(true);
      const box = await page.locator("canvas").boundingBox();
      if (!box) throw new Error("no canvas");
      const dot = await page.locator(".pin-dot").boundingBox();
      if (!dot) throw new Error("no dot");
      const ghosts = await api(page, (v) =>
        (v as unknown as { ghosts(): string[] }).ghosts(),
      );
      const [under] = await underWithout(
        doc,
        await camera(page),
        [
          {
            x: dot.x + dot.width / 2 - box.x,
            y: dot.y + dot.height / 2 - box.y,
          },
        ],
        ghosts,
      );
      expect(under, label).toBe(list[0]?.id);
      // Targets
      const small = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            ".top a, .top button, .views button, main .btn, main .back, main .btn-small",
          ),
        ]
          .map((el) => ({
            n: el.textContent?.trim().slice(0, 20),
            h: el.getBoundingClientRect().height,
            w: el.getBoundingClientRect().width,
          }))
          .filter((b) => b.h > 0 && (b.h < 44 || b.w < 44)),
      );
      expect(small, label).toEqual([]);
      const contrast = await worstTextContrast(page);
      expect(
        contrast.ratio,
        `${label}: ${contrast.where}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
    await doc.close();
  });
});

test.describe("touch on a tablet held sideways", () => {
  test.use({ hasTouch: true, viewport: { width: 1180, height: 820 } });
  test("a tap chooses a muscle, one finger turns, two fingers zoom", async ({
    page,
    context,
  }) => {
    test.skip(
      isTouch(),
      "the phone project is postponed (docs/specs/7-viewer.md)",
    );
    test.setTimeout(120_000);
    await open(page, "en", true);
    const doc = await context.newPage();
    await openTestDocument(doc);
    const cam = await camera(page);
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    // A point under which the test's own rays find a muscle that reaches the canvas.
    const grid: { x: number; y: number }[] = [];
    for (let y = 40; y < cam.height; y += 12)
      for (let x = 40; x < cam.width; x += 12) grid.push({ x, y });
    const reach = await page.evaluate(
      ({ grid, left, top }) =>
        grid.map(
          (p) =>
            document.elementFromPoint(left + p.x, top + p.y) ===
            document.querySelector("canvas"),
        ),
      { grid, left: box.x, top: box.y },
    );
    const free = grid.filter((_, i) => reach[i]);
    const found = await underPoints(doc, cam, free);
    const target = found.find((p) => p.what !== "bone" && p.what !== "none");
    if (!target) throw new Error("no muscle in the front view");
    await page.touchscreen.tap(box.x + target.x, box.y + target.y);
    await expect(heading(page)).toHaveText(nameOf(target.what, "en"));
    await settle(page);

    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[],
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : points,
      });
    const cx = box.x + box.width * 0.7;
    const cy = box.y + box.height * 0.5;
    const before = await camera(page);
    await touch("touchStart", [{ x: cx, y: cy }]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [{ x: cx + i * 12, y: cy + i * 3 }]);
    await page.waitForTimeout(150);
    await touch("touchEnd", []);
    await settle(page);
    const turned = await camera(page);
    expect(
      Math.hypot(
        ...turned.position.map((v, i) => v - (before.position[i] ?? 0)),
      ),
    ).toBeGreaterThan(0.02);

    const radius = (c: Cam) =>
      Math.hypot(...c.position.map((v, i) => v - (c.target[i] ?? 0)));
    await touch("touchStart", [
      { x: cx - 20, y: cy },
      { x: cx + 20, y: cy },
    ]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [
        { x: cx - 20 - i * 14, y: cy },
        { x: cx + 20 + i * 14, y: cy },
      ]);
    await touch("touchEnd", []);
    await settle(page);
    expect(radius(await camera(page))).toBeLessThan(radius(turned) - 0.02);
    await doc.close();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// The chosen muscle differs from its neighbours without colour (docs/DESIGN.md, "Chosen without colour"): on the
// pixels of the live canvas its mean luminance is at least 3:1 against the tissue beside it, also as seen with
// protanopia and deuteranopia (Machado, Oliveira and Fernandes 2009, full severity, on linear light).

test.describe("chosen without colour", () => {
  test("the chosen muscle is at least 3:1 brighter than its neighbours, also with protanopia and deuteranopia", async ({
    page,
    context,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "en", true);
    const doc = await context.newPage();
    await openTestDocument(doc);
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    const results: {
      id: string;
      normal: number;
      protan: number;
      deutan: number;
    }[] = [];
    for (const [index, m] of list.entries()) {
      await press(page, "KeyN");
      if (!m.shaped || index % 3 !== 0) continue;
      await settle(page);
      const dot = await page.locator(".pin-dot").boundingBox();
      if (!dot) throw new Error("no dot");
      const cx = Math.round(dot.x + dot.width / 2 - box.x);
      const cy = Math.round(dot.y + dot.height / 2 - box.y);
      // Which muscle lies under each point of a 4 px grid around the pin, by the test's own rays.
      const half = 150;
      const grid: { x: number; y: number }[] = [];
      for (let y = cy - half; y <= cy + half; y += 4)
        for (let x = cx - half; x <= cx + half; x += 4)
          if (x > 0 && y > 0 && x < box.width && y < box.height)
            grid.push({ x, y });
      const ghosts = await api(page, (v) =>
        (v as unknown as { ghosts(): string[] }).ghosts(),
      );
      const what = await underWithout(doc, await camera(page), grid, ghosts);
      const shot = await picture(page);
      if (process.env.SHOTS)
        await page.screenshot({ path: `${process.env.SHOTS}/${m.id}.png` });
      const result = await page.evaluate(
        async ({ base64, grid, what, id, cssWidth }) => {
          const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
          const image = await createImageBitmap(new Blob([bytes]));
          const context = new OffscreenCanvas(
            image.width,
            image.height,
          ).getContext("2d");
          if (!context) throw new Error("no 2D context");
          context.drawImage(image, 0, 0);
          const lin = (v: number) => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          };
          const sim = {
            normal: [
              [1, 0, 0],
              [0, 1, 0],
              [0, 0, 1],
            ],
            protan: [
              [0.152286, 1.052583, -0.204868],
              [0.114503, 0.786281, 0.099216],
              [-0.003882, -0.048116, 1.051998],
            ],
            deutan: [
              [0.367322, 0.860646, -0.227968],
              [0.280085, 0.672501, 0.047413],
              [-0.01182, 0.04294, 0.968881],
            ],
          } as const;
          const lum = (px: Uint8ClampedArray, k: keyof typeof sim) => {
            const rgb = [lin(px[0] ?? 0), lin(px[1] ?? 0), lin(px[2] ?? 0)];
            const m = sim[k];
            const out = m.map((row) =>
              Math.min(
                1,
                Math.max(
                  0,
                  row[0] * (rgb[0] as number) +
                    row[1] * (rgb[1] as number) +
                    row[2] * (rgb[2] as number),
                ),
              ),
            );
            return (
              0.2126 * (out[0] as number) +
              0.7152 * (out[1] as number) +
              0.0722 * (out[2] as number)
            );
          };
          const isChosen = grid.map((_, i) => what[i] === id);
          // Neighbours: other tissue 8 to 12 px (2 or 3 cells) from the chosen muscle. The first cell is left out: on
          // the edge a pixel is often the chosen muscle itself or its pale outline, although the ray passes beside it.
          const at = new Map(grid.map((p, i) => [`${p.x},${p.y}`, i]));
          const chosenWithin = (i: number, reach: number) => {
            const p = grid[i] as { x: number; y: number };
            for (let dy = -reach; dy <= reach; dy += 4)
              for (let dx = -reach; dx <= reach; dx += 4) {
                const j = at.get(`${p.x + dx},${p.y + dy}`);
                if (j !== undefined && isChosen[j]) return true;
              }
            return false;
          };
          const near = (i: number) =>
            chosenWithin(i, 12) && !chosenWithin(i, 4);
          const sums = {
            normal: [0, 0, 0, 0],
            protan: [0, 0, 0, 0],
            deutan: [0, 0, 0, 0],
          };
          grid.forEach((p, i) => {
            const w = what[i];
            const chosen = isChosen[i];
            if (!chosen && (w === "none" || !near(i))) return;
            const scale = image.width / cssWidth;
            const px = context.getImageData(
              Math.round(p.x * scale),
              Math.round(p.y * scale),
              1,
              1,
            ).data;
            for (const k of ["normal", "protan", "deutan"] as const) {
              const s = sums[k];
              if (chosen) {
                s[0] = (s[0] as number) + lum(px, k);
                s[1] = (s[1] as number) + 1;
              } else {
                s[2] = (s[2] as number) + lum(px, k);
                s[3] = (s[3] as number) + 1;
              }
            }
          });
          const ratio = (k: keyof typeof sums) => {
            const s = sums[k];
            if (!s[1] || !s[3]) return Number.NaN;
            return (
              ((s[0] as number) / (s[1] as number) + 0.05) /
              ((s[2] as number) / (s[3] as number) + 0.05)
            );
          };
          return {
            normal: ratio("normal"),
            protan: ratio("protan"),
            deutan: ratio("deutan"),
          };
        },
        {
          base64: shot.toString("base64"),
          grid,
          what,
          id: m.id,
          cssWidth: box.width,
        },
      );
      results.push({ id: m.id, ...result });
    }
    expect(results.length).toBeGreaterThanOrEqual(10);
    test.info().annotations.push({
      type: "contrast",
      description: results
        .map(
          (r) =>
            `${r.normal.toFixed(1)}/${r.protan.toFixed(1)}/${r.deutan.toFixed(1)}`,
        )
        .join(" "),
    });
    const low = results.filter(
      (r) => !(r.normal >= 3 && r.protan >= 3 && r.deutan >= 3),
    );
    expect(low, JSON.stringify(low)).toEqual([]);
    await doc.close();
  });
});

test.describe("partial muscles", () => {
  for (const lang of ["ru", "en"] as const) {
    test(`every muscle the model has only in part says so, with a line for its reason or a neutral one (${lang})`, async ({
      page,
    }) => {
      test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
      const partial = manifest.muscles.filter((m) => m.coverage === "partial");
      expect(partial.length).toBeGreaterThan(0);
      await open(page, lang, true);
      const line =
        lang === "ru"
          ? /В модели есть только часть этой мышцы/
          : /The model has only part of this muscle/;
      for (const m of partial) {
        await page.keyboard.press("Slash");
        await page.keyboard.type(nameOf(m.id, lang));
        // Several muscles can share a first word: take the option with this muscle's full name.
        await page
          .getByRole("option", {
            name: new RegExp(nameOf(m.id, lang).slice(0, 12), "i"),
          })
          .first()
          .click();
        await expect(heading(page)).toHaveText(nameOf(m.id, lang));
        await expect(
          page.locator("main .note").filter({ hasText: line }),
        ).toHaveCount(1);
      }
      // A muscle that is complete has no such line.
      const whole = manifest.muscles.find(
        (m) => m.coverage === "complete" && m.state !== "missing",
      );
      if (!whole) throw new Error("no complete muscle");
      await page.keyboard.press("Slash");
      await page.keyboard.type(nameOf(whole.id, lang));
      await page
        .getByRole("option", {
          name: new RegExp(nameOf(whole.id, lang).slice(0, 12), "i"),
        })
        .first()
        .click();
      await expect(heading(page)).toHaveText(nameOf(whole.id, lang));
      await expect(
        page.locator("main .note").filter({ hasText: line }),
      ).toHaveCount(0);
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------
// Speed: while the camera moves or the learner drags, nothing is searched for the pin (it is one 3D point that is
// only projected), and the search for a visible point runs once when the view has come to rest. Counted, not timed,
// so a busy computer does not change the result.

test.describe("speed", () => {
  test("a camera move and a drag make no ray search for the pin, the search runs once at rest, and the fade of ribs is throttled", async ({
    page,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "en");
    type Stats = {
      pinSearches: number;
      pinRays: number;
      fadeRays: number;
      fadeWork: number;
      pinMs: number;
    };
    const stats = () =>
      page.evaluate(() =>
        (
          window as unknown as { __viewer: { stats(): Stats } }
        ).__viewer.stats(),
      );
    // With no muscle chosen nothing fades: turning the camera visits no mesh for the fade.
    const idle = await stats();
    const home = await page.locator("canvas").boundingBox();
    if (!home) throw new Error("no canvas");
    await page.mouse.move(
      home.x + home.width * 0.7,
      home.y + home.height * 0.5,
    );
    await page.mouse.down();
    await page.mouse.move(
      home.x + home.width * 0.7 + 90,
      home.y + home.height * 0.5 + 20,
      {
        steps: 12,
      },
    );
    await page.mouse.up();
    await settle(page);
    expect(
      (await stats()).fadeWork - idle.fadeWork,
      "no work for the fade while nothing fades",
    ).toBe(0);
    await press(page, "Digit1");
    await settle(page);
    await press(page, "KeyN");
    await settle(page);
    const rested = await stats();
    expect(rested.pinSearches, "one search when the view came to rest").toBe(1);
    expect(rested.pinRays, "one ray to turn the found pixel into a point").toBe(
      1,
    );

    // A drag: the camera turns for about a second.
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    const t0 = Date.now();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5);
    await page.mouse.down();
    for (let i = 0; i < 30; i++) {
      await page.mouse.move(
        box.x + box.width * 0.7 + i * 6,
        box.y + box.height * 0.5 + i * 2,
      );
      await page.waitForTimeout(16);
      // The learner stops to look, with the button still down: that is not yet the end of the drag.
      if (i === 15) await page.waitForTimeout(600);
    }
    const during = await stats();
    const elapsed = Date.now() - t0;
    await page.mouse.up();
    expect(
      during.pinSearches - rested.pinSearches,
      "no pin search while dragging",
    ).toBe(0);
    expect(during.pinRays - rested.pinRays, "no pin ray while dragging").toBe(
      0,
    );
    // Nine rays for one pass of the fade, at most one pass in 250 ms (plus the one waiting at the end).
    expect(during.fadeRays - rested.fadeRays).toBeLessThanOrEqual(
      9 * (Math.ceil(elapsed / 250) + 1),
    );

    // A move to another muscle and back to a view.
    await settle(page);
    await press(page, "KeyN");
    await settle(page);
    await press(page, "Digit3");
    await settle(page);
    const after = await stats();
    // Two changes (a muscle, a view) cause a few searches at rest (one for the state, one for the camera), never one for each frame.
    expect(after.pinSearches - during.pinSearches).toBeLessThanOrEqual(6);
    // At most one ray for each search: from a side where the muscle cannot be seen there is no pixel to send one to.
    expect(after.pinRays - during.pinRays).toBeGreaterThan(0);
    expect(after.pinRays - during.pinRays).toBeLessThanOrEqual(
      after.pinSearches - during.pinSearches,
    );
    // A muscle with no shape has no pin at all.
    const noShape = list.find((m) => !m.shaped);
    if (!noShape) throw new Error("no muscle without a shape");
    await page.keyboard.press("Slash");
    await page.keyboard.type(nameOf(noShape.id, "en"));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(heading(page)).toHaveText(nameOf(noShape.id, "en"));
    await expect(page.locator(".pin")).toHaveAttribute("data-on", "0");
  });
});

// ---------------------------------------------------------------------------------------------------------------
// The title never breaks a word and never leaves its column: all 42 names in both languages, five widths.

test.describe("titles", () => {
  test("no word of any title is split over two lines and no title leaves its column, in both languages at five widths", async ({
    page,
  }) => {
    test.skip(isTouch(), "phone is postponed (docs/specs/7-viewer.md)");
    test.setTimeout(400_000);
    // Only words are measured here. Without the model files nothing has to be drawn for the 420 titles.
    await page.route("**/models/*.glb", (route) => route.abort());
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const lang of ["ru", "en"] as const) {
      await page.goto(`/${lang}/`);
      await expect(heading(page)).toHaveText(words[lang].region);
      await page.waitForFunction(() => "__viewer" in window);
      for (const width of [1024, 1180, 1280, 1440, 1920]) {
        await page.setViewportSize({
          width,
          height: width === 1920 ? 1080 : 820,
        });
        await press(page, "Escape");
        for (const m of list) {
          await press(page, "KeyN");
          await expect(heading(page)).toHaveText(nameOf(m.id, lang));
          const check = () =>
            page.evaluate(async () => {
              await document.fonts.ready;
              await new Promise((r) => setTimeout(r, 0));
              const h1 = document.getElementById("atlas-h1");
              const column = document.querySelector("main");
              if (!h1 || !column) return "no title";
              const box = h1.getBoundingClientRect();
              const edge = column.getBoundingClientRect().right;
              if (box.right > edge + 1 || h1.scrollWidth > h1.clientWidth + 1)
                return `leaves its column (${h1.scrollWidth} in ${h1.clientWidth})`;
              const text = [...h1.childNodes].find(
                (n) => n.nodeType === 3 || n.firstChild?.nodeType === 3,
              );
              const node = (text?.nodeType === 3 ? text : text?.firstChild) as
                | Text
                | undefined;
              if (!node) return "";
              const value = node.textContent ?? "";
              for (const word of value.matchAll(/[^\s-]+/g)) {
                const range = document.createRange();
                range.setStart(node, word.index ?? 0);
                range.setEnd(node, (word.index ?? 0) + word[0].length);
                const tops = new Set(
                  [...range.getClientRects()].map((r) => Math.round(r.top / 4)),
                );
                if (tops.size > 1) return `word split: ${word[0]}`;
              }
              return "";
            });
          // The size is set within a frame or two of the new title (the face is measured in the page).
          await expect
            .poll(check, {
              timeout: 3000,
              message: `${lang} ${width}: ${nameOf(m.id, lang)}`,
            })
            .toBe("");
        }
      }
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Repair 2: the chosen muscle on its own points, filtering in three languages, a click on the model on other pages,
// the search field, the live regions, the label of the isolation button and the title after a page change.

/** The colour of the picture at points of the canvas (a 3x3 average), for the highlight check. */
const coloursAt = (
  page: Page,
  shot: Buffer,
  points: { x: number; y: number }[],
  cssWidth: number,
) =>
  page.evaluate(
    async ({ base64, points, cssWidth }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes]));
      const scale = image.width / cssWidth;
      const context = new OffscreenCanvas(image.width, image.height).getContext(
        "2d",
      );
      if (!context) throw new Error("no 2D context");
      context.drawImage(image, 0, 0);
      return points.map((p) => {
        const { data } = context.getImageData(
          Math.max(0, Math.round(p.x * scale) - 1),
          Math.max(0, Math.round(p.y * scale) - 1),
          3,
          3,
        );
        let r = 0;
        let g = 0;
        let b = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i] ?? 0;
          g += data[i + 1] ?? 0;
          b += data[i + 2] ?? 0;
        }
        const n = data.length / 4;
        return { r: r / n, g: g / n, b: b / n };
      });
    },
    { base64: shot.toString("base64"), points, cssWidth },
  );
const isRed = (c: { r: number; g: number }) => c.r > 120 && c.r > 1.5 * c.g;

test.describe("the chosen muscle", () => {
  for (const lang of ["ru", "en"] as const)
    test(`a muscle picked from the list is red on its own points and the other muscles stay dim (${lang})`, async ({
      page,
      context,
    }) => {
      test.skip(isTouch(), "uses the keyboard");
      test.setTimeout(120_000);
      await open(page, lang, true);
      const doc = await context.newPage();
      await openTestDocument(doc);
      const target = list.filter((m) => m.shaped)[5]?.id as string;
      await press(page, "Slash");
      await page.keyboard.type(nameOf(target, lang));
      await press(page, "Enter");
      await expect(heading(page)).toHaveText(nameOf(target, lang));
      await settle(page);
      const cam = await camera(page);
      const box = await page.locator("canvas").boundingBox();
      if (!box) throw new Error("no canvas");
      const grid: { x: number; y: number }[] = [];
      for (let y = 8; y < cam.height; y += 7)
        for (let x = 8; x < cam.width; x += 7) grid.push({ x, y });
      const reach = await page.evaluate(
        ({ grid, left, top }) => {
          const c = document.querySelector("canvas");
          return grid.map(
            (p) => document.elementFromPoint(left + p.x, top + p.y) === c,
          );
        },
        { grid, left: box.x, top: box.y },
      );
      const free = grid.filter((_, i) => reach[i]);
      const ghosts = await api(page, (v) =>
        (v as unknown as { ghosts(): string[] }).ghosts(),
      );
      const first = await underWithout(doc, cam, free, ghosts);
      const around = await underWithout(
        doc,
        cam,
        free.flatMap((p) => [
          { x: p.x - 4, y: p.y },
          { x: p.x + 4, y: p.y },
          { x: p.x, y: p.y - 4 },
          { x: p.x, y: p.y + 4 },
        ]),
        ghosts,
      );
      const stable = free
        .map((p, i) => ({ ...p, what: first[i] as string }))
        .filter((p, i) =>
          around.slice(i * 4, i * 4 + 4).every((q) => q === p.what),
        );
      const mine = stable.filter((p) => p.what === target);
      const others = stable
        .filter((p) => p.what !== target && p.what.startsWith("ta2-"))
        .filter((_, i) => i % 3 === 0)
        .slice(0, 120);
      expect(mine.length, "points of the chosen muscle").toBeGreaterThanOrEqual(
        10,
      );
      expect(others.length, "points of other muscles").toBeGreaterThanOrEqual(
        10,
      );
      const shot = await picture(page);
      const red = (await coloursAt(page, shot, mine, cam.width)).filter(isRed);
      const wrong = (await coloursAt(page, shot, others, cam.width)).filter(
        isRed,
      );
      expect(red.length / mine.length, "chosen muscle is red").toBeGreaterThan(
        0.8,
      );
      expect(wrong.length / others.length, "others are dim").toBeLessThan(0.1);
      await doc.close();
    });

  test("keyboard: typing a word of a muscle's name in Russian, English or Latin keeps that muscle, drops the unrelated ones, and a wrong word finds nothing", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the keyboard");
    await open(page, "en", true);
    const all = (
      muscles as {
        id: string;
        names: Record<"ru" | "en" | "la", { text: string }>;
      }[]
    ).filter((m) => list.some((l) => l.id === m.id));
    const options = page.getByRole("option");
    const listed = list.length;
    for (const index of [5, 20, list.length - 1]) {
      const m = all.find((x) => x.id === list[index]?.id);
      if (!m) throw new Error("no muscle");
      for (const lang of ["ru", "en", "la"] as const) {
        const words = m.names[lang].text.split(/\s+/);
        const word = (lang === "la" ? words[1] : words[0]) as string;
        await press(page, "Slash");
        await page.getByRole("combobox").fill(word.slice(0, 6));
        await expect(options.first()).toBeVisible();
        const texts = await options.allTextContents();
        expect(
          texts.some((t) => t.includes(m.names.en.text)),
          `${lang} "${word}" keeps ${m.names.en.text}`,
        ).toBe(true);
        expect(texts.length, `${lang} "${word}" is a filter`).toBeLessThan(
          listed,
        );
        // Entries that do not share the word with it are gone.
        const first = all[0];
        if (first && !normaliseForTest(first, word.slice(0, 6)))
          expect(
            texts.some((t) => t.includes(first.names.en.text)),
            `${lang} "${word}" drops ${first.names.en.text}`,
          ).toBe(false);
        await page.keyboard.press("Escape");
        await page.getByRole("combobox").fill("");
        await page.keyboard.press("Escape");
        await page.locator("body").click({ position: { x: 5, y: 400 } });
      }
    }
    await press(page, "Slash");
    await page.getByRole("combobox").fill("zzqxw");
    await expect(options).toHaveCount(0);
    await expect(
      page.getByText("Nothing found. Check the spelling."),
    ).toBeVisible();
  });
});

/** Whether any of the three names of an entry has a word starting with the query (lower case, no accents). */
function normaliseForTest(
  m: { names: Record<"ru" | "en" | "la", { text: string }> },
  q: string,
) {
  const n = (t: string) => t.toLowerCase().replaceAll("ё", "е");
  return Object.values(m.names).some((v) =>
    n(v.text)
      .split(/[^\p{L}\p{N}]+/u)
      .some((w) => w.startsWith(n(q))),
  );
}

test.describe("other pages, search field, live regions, labels", () => {
  for (const where of ["about", "credits"] as const)
    test(`a click on the model on ${where} opens the Atlas with that muscle, in the same language, with the focus on its title`, async ({
      page,
      context,
    }) => {
      test.skip(isTouch(), "uses the mouse");
      test.setTimeout(120_000);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/ru/${where}/`);
      await page.waitForFunction(() =>
        (
          window as unknown as { __viewer?: { loaded(): boolean } }
        ).__viewer?.loaded(),
      );
      await settle(page);
      const doc = await context.newPage();
      await openTestDocument(doc);
      const cam = await camera(page);
      const box = await page.locator("canvas").boundingBox();
      if (!box) throw new Error("no canvas");
      const grid: { x: number; y: number }[] = [];
      for (let y = 20; y < cam.height; y += 11)
        for (let x = 20; x < cam.width; x += 11) grid.push({ x, y });
      const reach = await page.evaluate(
        ({ grid, left, top }) => {
          const c = document.querySelector("canvas");
          return grid.map(
            (p) => document.elementFromPoint(left + p.x, top + p.y) === c,
          );
        },
        { grid, left: box.x, top: box.y },
      );
      const free = grid.filter((_, i) => reach[i]);
      const under = await underPoints(doc, cam, free);
      const point = under.find((p) => p.what.startsWith("ta2-"));
      if (!point) throw new Error(`no muscle under the canvas on ${where}`);
      await page.mouse.click(box.x + point.x, box.y + point.y);
      await expect(page).toHaveURL(/\/ru\/$/);
      await expect(heading(page)).toHaveText(nameOf(point.what, "ru"));
      await expect(heading(page)).toBeFocused();
      await doc.close();
    });

  test("the search field: coming back before it closes keeps it open for typing, and a reopened list starts at its first row, in view", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the keyboard");
    await open(page, "en", true);
    const search = page.getByRole("combobox");
    await search.focus();
    await page.keyboard.type("Delt");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    // Coming back by keyboard selects the text; the cursor goes to its end before typing on.
    await page.keyboard.press("End");
    await page.keyboard.type("oid");
    await page.waitForTimeout(400);
    await expect(search).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Enter");
    await expect(heading(page)).toHaveText("Deltoid muscle");

    // A deep row reached but not chosen, then the field leaves and comes back: the list starts at its top again.
    await press(page, "Slash");
    for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowDown");
    await expect(search).toHaveAttribute("aria-activedescendant", "opt-20");
    await page.keyboard.press("Escape");
    await page.locator("body").click({ position: { x: 5, y: 400 } });
    await press(page, "Slash");
    await expect(search).toHaveAttribute("aria-activedescendant", "opt-0");
    await page.locator("body").click({ position: { x: 5, y: 400 } });

    // A deep row chosen, then the field comes back: the list starts at its top and that row is in view.
    await press(page, "Slash");
    for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.locator("body").click({ position: { x: 5, y: 400 } });
    await press(page, "Slash");
    await expect(search).toHaveAttribute("aria-expanded", "true");
    await expect(search).toHaveAttribute("aria-activedescendant", "opt-0");
    const inView = await page.evaluate(() => {
      const list = document.getElementById("muscle-list");
      const row = document.getElementById("opt-0");
      if (!list || !row) return false;
      const a = list.getBoundingClientRect();
      const b = row.getBoundingClientRect();
      return b.top >= a.top - 1 && b.bottom <= a.bottom + 1;
    });
    expect(inView).toBe(true);
  });

  test("the live regions stay in the page and only their words change; a repeated message is heard again; hiding and isolating are announced", async ({
    page,
  }) => {
    test.skip(isTouch(), "uses the keyboard");
    await open(page, "en", true);
    const regions = page.locator("[data-announce]");
    await expect(regions).toHaveCount(2);
    const handles = await regions.elementHandles();
    const words = async () =>
      page.evaluate(() =>
        [...document.querySelectorAll("[data-announce]")].map(
          (e) => e.textContent,
        ),
      );
    const choose = async () => {
      await press(page, "Slash");
      await page.keyboard.type("Deltoid");
      await press(page, "Enter");
      await expect(announced(page)).toContainText("Deltoid");
    };
    await choose();
    const first = await words();
    await choose();
    const second = await words();
    // The same words said again land in the other region, so that they are heard again.
    expect(first.filter(Boolean)).toHaveLength(1);
    expect(second.filter(Boolean)).toEqual(first.filter(Boolean));
    expect(second.map(Boolean)).not.toEqual(first.map(Boolean));
    await press(page, "KeyH");
    await expect(announced(page)).toContainText("hidden");
    await press(page, "KeyH");
    await expect(announced(page)).toContainText("visible again");
    await press(page, "KeyI");
    await expect(announced(page)).toContainText("other muscles are hidden");
    for (const h of handles)
      expect(await h.evaluate((e) => e.isConnected)).toBe(true);
    expect(await regions.count()).toBe(2);
  });

  for (const lang of ["en", "ru"] as const)
    test(`the button that ends isolation says so, and the muscles hidden stay hidden (${lang})`, async ({
      page,
    }) => {
      test.skip(isTouch(), "uses the keyboard");
      await open(page, lang, true);
      const label =
        lang === "en" ? "Show the other muscles" : "Показать остальные мышцы";
      const all = lang === "en" ? "Bring everything back" : "Вернуть всё";
      await press(page, "KeyN");
      await press(page, "KeyH");
      await press(page, "KeyN");
      await press(page, "KeyN");
      await press(page, "KeyI");
      await page.getByRole("button", { name: label }).click();
      const hiddenLeft = (await drawn(page)).length;
      expect(hiddenLeft).toBe(list.filter((m) => m.shaped).length - 1);
      await expect(page.getByRole("button", { name: all })).toBeVisible();
    });

  for (const [lang, name] of [
    ["en", "Coracobrachialis muscle"],
    ["ru", "Клювовидно-плечевая мышца"],
  ] as const)
    test(`a long title stays inside its column after a visit to About and back (${lang})`, async ({
      page,
    }) => {
      test.skip(isTouch(), "uses the mouse");
      await page.setViewportSize({ width: 1024, height: 768 });
      await open(page, lang, true);
      await press(page, "Slash");
      await page.keyboard.type(name);
      await press(page, "Enter");
      await expect(heading(page)).toHaveText(name);
      await page
        .getByRole("navigation")
        .getByRole("link", { name: lang === "en" ? "About" : "О проекте" })
        .click();
      await page.waitForURL(/about/);
      await page
        .getByRole("navigation")
        .getByRole("link", { name: lang === "en" ? "Atlas" : "Атлас" })
        .click();
      await expect(heading(page)).toHaveText(name);
      await expect
        .poll(() =>
          page.evaluate(() => {
            const h = document.getElementById("atlas-h1");
            return h ? h.scrollWidth <= h.clientWidth + 1 : false;
          }),
        )
        .toBe(true);
    });
});
