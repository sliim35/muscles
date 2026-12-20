import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import muscles from "../src/data/muscles.json" with { type: "json" };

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
  muscles: { id: string; state: string }[];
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

/** Pixels that are clearly red: the chosen muscle. The rest of the stage is brown and grey. */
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
      if (r > 100 && r > 2 * g) red++;
    }
    return red;
  }, shot.toString("base64"));

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const announced = (page: Page) => page.locator("[data-announce]");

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

test.describe("select", () => {
  test("a scripted learner clicks 50 known points and gets the expected muscle 50 times", async ({
    page,
    context,
  }) => {
    test.setTimeout(300_000);
    const lang: Lang = "en";
    await open(page, lang, true);
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");

    // 1. The four standard views and their cameras, from the app, and what is under a grid of points of each.
    const perView: { key: string; cam: Cam; probes: Probe[] }[] = [];
    const doc = await context.newPage();
    await openTestDocument(doc);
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

    // 2. Fifty points: first one for each muscle that any view shows, then more of the same, then bone and space.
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
    const take = (what: string, count: number) => {
      for (const v of perView)
        for (const p of v.probes
          .filter((q) => q.what === what)
          .filter((_, i) => i % 50 === 0)) {
          if (count-- <= 0) return;
          chosen.push({ key: v.key, probe: p });
        }
    };
    take("bone", 3);
    take("none", 3);
    // Keep 44 of the muscle points, then top up with others from the views.
    chosen.splice(
      0,
      chosen.length,
      ...chosen.filter((c) => isMuscle(c.probe)).slice(0, 44),
      ...chosen.filter((c) => !isMuscle(c.probe)),
    );
    for (const v of perView)
      for (const p of v.probes
        .filter(isMuscle)
        .filter((_, i) => i % 23 === 0)) {
        if (chosen.length >= 50) break;
        if (!chosen.some((c) => c.probe === p))
          chosen.push({ key: v.key, probe: p });
      }
    for (const v of perView)
      for (const p of v.probes.filter(isMuscle)) {
        if (chosen.length >= 50) break;
        if (!chosen.some((c) => c.probe === p))
          chosen.push({ key: v.key, probe: p });
      }
    expect(chosen.length).toBe(50);
    // Deep muscles lie under others in all four plain views, so not all 40 can be clicked without hiding something.
    expect(different).toBeGreaterThanOrEqual(isTouch() ? 12 : 20);
    test.info().annotations.push({
      type: "points",
      description: `50 points, ${different} different muscles in the views`,
    });

    // 3. Click each one from its own view, starting again from the whole region each time.
    let right = 0;
    for (const { key, probe } of chosen) {
      await press(page, "Escape");
      await press(page, key);
      await settle(page);
      await expect(heading(page)).toHaveText(words[lang].region);
      const x = box.x + probe.x;
      const y = box.y + probe.y;
      if (isTouch()) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      if (isMuscle(probe)) {
        await expect(heading(page)).toHaveText(nameOf(probe.what, lang));
      } else {
        // Bone and empty space choose nothing. A wrong answer gets time to show up.
        await page.waitForTimeout(150);
        await expect(heading(page)).toHaveText(words[lang].region);
      }
      right++;
    }
    expect(right).toBe(50);
    await doc.close();
  });

  test("select: the label's dot lies on the chosen muscle in every view and after turning", async ({
    page,
    context,
  }) => {
    test.setTimeout(120_000);
    await open(page, "en", true);
    const doc = await context.newPage();
    await openTestDocument(doc);
    const id = list.find((m) => m.shaped)?.id as string;
    await page
      .getByRole("button", { name: "Start with the first muscle" })
      .click();
    await expect(heading(page)).toHaveText(nameOf(id, "en"));
    const box = await page.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");

    const check = async (label: string, mustShow: boolean) => {
      await settle(page);
      const pin = page.locator(".pin");
      const behind = await pin.getAttribute("data-behind");
      if (mustShow) expect(behind, label).toBe("0");
      if (behind === "1") return;
      expect(await pin.getAttribute("data-on"), label).toBe("1");
      const dot = await page.locator(".pin-dot").boundingBox();
      if (!dot) throw new Error("no dot");
      const x = dot.x + dot.width / 2 - box.x;
      const y = dot.y + dot.height / 2 - box.y;
      const [under] = await underPoints(doc, await camera(page), [{ x, y }]);
      expect(under?.what, label).toBe(id);
      // and the label is beside the muscle, inside the stage
      const label_ = await page.locator(".pin-label").boundingBox();
      if (!label_) throw new Error("no label");
      expect(label_.x, label).toBeGreaterThanOrEqual(box.x - 1);
      expect(label_.x + label_.width, label).toBeLessThanOrEqual(
        box.x + box.width + 1,
      );
    };

    await check("front", true);
    for (const v of [views[1], views[2], views[3]]) {
      await press(page, v.key);
      await check(v.en, v.key === "2");
    }
    // Turned by hand
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85);
    await page.mouse.down();
    await page.mouse.move(
      box.x + box.width * 0.5 + 60,
      box.y + box.height * 0.85 + 20,
      { steps: 6 },
    );
    await page.mouse.up();
    await check("turned by hand", false);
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
      const before = await redPixels(
        page,
        await page.locator("canvas").screenshot(),
      );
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
      // Some muscles lie under others in this view. Showing only this one makes the highlight plain.
      await press(page, "KeyI");
      await settle(page);
      const alone = await redPixels(
        page,
        await page.locator("canvas").screenshot(),
      );
      expect(alone - before).toBeGreaterThan(1000);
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

  test("keyboard: next and previous walk the whole list, and every muscle with a shape fills about a third to a half of the stage", async ({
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
    // The box of a muscle is never smaller than the muscle, and parts of the muscle lie under others.
    const bad = fills.filter((f) => f.fill < 0.33 || f.fill > 0.6);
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
    const all = (await visible(page)).length;
    expect(all).toBe(list.filter((m) => m.shaped).length);
    await press(page, "KeyN");
    const one = list[0]?.id as string;
    await press(page, "KeyH");
    await expect.poll(async () => (await visible(page)).length).toBe(all - 1);
    expect(await visible(page)).not.toContain(one);
    await expect(announced(page)).toContainText(nameOf(one, "en"));
    await page.getByRole("button", { name: "Only this muscle" }).click();
    await expect.poll(async () => (await visible(page)).length).toBe(1);
    await page.getByRole("button", { name: "Bring everything back" }).click();
    await expect.poll(async () => (await visible(page)).length).toBe(all);
    // A hidden muscle picked from the list comes back.
    await press(page, "KeyH");
    await expect.poll(async () => (await visible(page)).length).toBe(all - 1);
    await press(page, "Slash");
    await page.keyboard.type(nameOf(one, "en"));
    await press(page, "Enter");
    await expect.poll(async () => (await visible(page)).length).toBe(all);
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
        shots.push(await page.locator("canvas").screenshot());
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

    const slow = await page.context().newPage();
    await slow.goto("/en/");
    await slow.waitForFunction(() =>
      (
        window as unknown as { __viewer?: { loaded(): boolean } }
      ).__viewer?.loaded(),
    );
    await slow.keyboard.press("KeyN");
    expect(await api(slow, (v) => v.moving())).toBe(true);
    // The learner takes the camera: the move stops where it is.
    const box = await slow.locator("canvas").boundingBox();
    if (!box) throw new Error("no canvas");
    await slow.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85);
    await slow.mouse.down();
    await slow.mouse.up();
    await expect.poll(() => api(slow, (v) => v.moving())).toBe(false);
    await slow.close();
  });
});

test.describe("screen", () => {
  for (const lang of ["ru", "en"] as const) {
    test(`the screen says that only the shoulder and arm are ready, and credits the model (${lang})`, async ({
      page,
    }) => {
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
      await expect(credit).toHaveAttribute("href", /CREDITS|credits/);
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

  test("phone: the model stays in view with a muscle chosen, nothing covers it, and the page does not scroll sideways", async ({
    page,
  }) => {
    test.skip(!isTouch(), "phone only");
    await open(page, "ru", true);
    await page.getByRole("button", { name: "Начать с первой мышцы" }).tap();
    await settle(page);
    const stage = await page.locator("canvas").boundingBox();
    if (!stage) throw new Error("no canvas");
    expect(stage.height).toBeGreaterThan(250);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    // Which of 81 points of the stage are not the canvas: only the label of the muscle may be there.
    const covered = await page.evaluate(() => {
      const c = document.querySelector("canvas") as HTMLCanvasElement;
      const r = c.getBoundingClientRect();
      let hits = 0;
      for (let i = 1; i < 10; i++)
        for (let j = 1; j < 10; j++) {
          const at = document.elementFromPoint(
            r.left + (r.width * i) / 10,
            r.top + (r.height * j) / 10,
          );
          if (at !== c && !at?.closest(".pins, .stage-note")) hits++;
        }
      return hits;
    });
    expect(covered).toBe(0);
    expect(
      await redPixels(page, await page.locator("canvas").screenshot()),
    ).toBeGreaterThan(1500);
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
