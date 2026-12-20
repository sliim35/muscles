import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// The files of the left upper limb in public/models/, loaded with three.js in a real browser, the way issue 7 will
// load them. The site gets no page for this: the test serves its own document and the three.js modules from
// node_modules, and the files come from the built site. See docs/specs/6-arm-export.md, "What issue 7 needs".

// three.js runs in the browser as a module this file cannot import, so its objects are not typed here.
// biome-ignore lint/suspicious/noExplicitAny: see above
type Loose = any;

const three = join(process.cwd(), "node_modules/three");
const html = `<!doctype html><meta charset="utf-8"><title>model files</title>
<script type="importmap">{"imports":{"three":"/__test/three/build/three.module.js","three/addons/":"/__test/three/examples/jsm/"}}</script>`;
const types: Record<string, string> = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
};

async function openTestDocument(page: Page) {
  await page.route("**/__test/page.html", (route) =>
    route.fulfill({ contentType: "text/html", body: html }),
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
}

// Runs in the browser. Loads the manifest and every file once and keeps them on window for the other steps.
async function loadEverything(page: Page) {
  return page.evaluate(async () => {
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
    const started = performance.now();
    const manifest = await (await fetch("/models/manifest.json")).json();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltfs = await Promise.all(
      manifest.files.map((f: { path: string }) =>
        loader.loadAsync(`/models/${f.path}`),
      ),
    );
    const w = window as unknown as Record<string, unknown>;
    w.THREE = THREE;
    w.manifest = manifest;
    w.gltfs = gltfs;
    const names = gltfs.map((g: { scene: { children: { name: string }[] } }) =>
      g.scene.children.map((c) => c.name),
    );
    return {
      names,
      loadMs: Math.round(performance.now() - started),
      files: manifest.files.map((f: { path: string }) => f.path),
    };
  });
}

test.describe("model files in a browser", () => {
  test("the files load, and the nodes are the manifest's meshes", async ({
    page,
    request,
  }) => {
    await openTestDocument(page);
    const loaded = await loadEverything(page);
    const manifest = await (await request.get("/models/manifest.json")).json();
    expect(loaded.files.length).toBe(manifest.files.length);
    manifest.files.forEach((f: { layer: string; nodes: number }, i: number) => {
      const ids = manifest.meshes
        .filter((m: { file: number }) => m.file === i)
        .map((m: { id: string }) => m.id)
        .sort();
      expect([...(loaded.names[i] ?? [])].sort(), f.layer).toEqual(ids);
    });
    test.info().annotations.push({
      type: "load time",
      description: `${loaded.loadMs} ms for ${manifest.files.length} files`,
    });
    // a file never changes under its name, so it may be cached for a year
    const file = await request.get(`/models/${manifest.files[0].path}`);
    expect(file.headers()["cache-control"]).toContain("immutable");
  });

  test("the manifest bounds are the loaded boxes, so a muscle can be framed before its file loads", async ({
    page,
  }) => {
    await openTestDocument(page);
    await loadEverything(page);
    const result = await page.evaluate(() => {
      const w = window as unknown as Record<string, Loose>;
      const { THREE, manifest, gltfs } = w;
      const worst: { id: string; mm: number }[] = [];
      let maxMm = 0;
      for (const m of manifest.meshes) {
        const node = gltfs[m.file].scene.getObjectByName(m.id);
        const box = new THREE.Box3().setFromObject(node);
        const want = new THREE.Box3(
          new THREE.Vector3(...m.bounds.min),
          new THREE.Vector3(...m.bounds.max),
        );
        const mm =
          1000 *
          Math.max(
            ...box.min
              .toArray()
              .map((v: number, i: number) =>
                Math.abs(v - want.min.getComponent(i)),
              ),
            ...box.max
              .toArray()
              .map((v: number, i: number) =>
                Math.abs(v - want.max.getComponent(i)),
              ),
          );
        if (mm > maxMm) maxMm = mm;
        if (mm > 0.05) worst.push({ id: m.id, mm });
      }
      // frame one muscle from the manifest: the camera looks at the middle of its box, far enough to see all of it
      const id = "ta2-2464-l-short-head-of-biceps-brachii";
      const m = manifest.meshes.find((x: { id: string }) => x.id === id);
      const box = new THREE.Box3(
        new THREE.Vector3(...m.bounds.min),
        new THREE.Vector3(...m.bounds.max),
      );
      const centre = box.getCenter(new THREE.Vector3());
      const radius = box.getSize(new THREE.Vector3()).length() / 2;
      const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
      const distance = radius / Math.sin(THREE.MathUtils.degToRad(15));
      camera.position.copy(centre).add(new THREE.Vector3(0, 0, distance));
      camera.lookAt(centre);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const frustum = new THREE.Frustum().setFromProjectionMatrix(
        new THREE.Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      const loaded = new THREE.Box3().setFromObject(
        gltfs[m.file].scene.getObjectByName(id),
      );
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(
        (i) =>
          new THREE.Vector3(
            i & 1 ? loaded.max.x : loaded.min.x,
            i & 2 ? loaded.max.y : loaded.min.y,
            i & 4 ? loaded.max.z : loaded.min.z,
          ),
      );
      return {
        meshes: manifest.meshes.length,
        worst,
        maxMm,
        framed: corners.every((c) => frustum.containsPoint(c)),
      };
    });
    expect(result.meshes).toBe(170);
    expect(result.worst).toEqual([]);
    expect(result.maxMm).toBeLessThan(0.05);
    expect(result.framed).toBe(true);
  });

  test("a tap on any muscle mesh picks that mesh, and its ID tells the muscle", async ({
    page,
  }) => {
    await openTestDocument(page);
    await loadEverything(page);
    const result = await page.evaluate(() => {
      const w = window as unknown as Record<string, Loose>;
      const { THREE, manifest, gltfs } = w;
      const layerIndex = manifest.files.findIndex(
        (f: { layer: string }) => f.layer === "muscles",
      );
      const meshes: Loose[] = [];
      gltfs[layerIndex].scene.traverse(
        (o: Loose) => o.isMesh && meshes.push(o),
      );
      for (const m of meshes) m.updateMatrixWorld(true);
      const raycaster = new THREE.Raycaster();
      const picked: Record<string, string> = {};
      const failed: string[] = [];
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const c = new THREE.Vector3();
      for (const mesh of meshes) {
        const g = mesh.geometry;
        const index = g.index;
        const triangles = index.count / 3;
        let ok = false;
        // try triangles spread over the mesh until a ray from 1 cm outside hits this mesh first
        for (let k = 0; k < 400 && !ok; k++) {
          const t = Math.floor(((k * 0.618033988) % 1) * triangles);
          a.fromBufferAttribute(
            g.attributes.position,
            index.getX(t * 3),
          ).applyMatrix4(mesh.matrixWorld);
          b.fromBufferAttribute(
            g.attributes.position,
            index.getX(t * 3 + 1),
          ).applyMatrix4(mesh.matrixWorld);
          c.fromBufferAttribute(
            g.attributes.position,
            index.getX(t * 3 + 2),
          ).applyMatrix4(mesh.matrixWorld);
          const normal = new THREE.Vector3()
            .crossVectors(b.clone().sub(a), c.clone().sub(a))
            .normalize();
          const centre = a.clone().add(b).add(c).divideScalar(3);
          raycaster.set(
            centre.clone().addScaledVector(normal, 0.01),
            normal.clone().negate(),
          );
          const hit = raycaster.intersectObjects(meshes, false)[0];
          if (hit && hit.object === mesh) {
            ok = true;
            picked[mesh.name] = hit.object.userData.muscleId;
          }
        }
        if (!ok) failed.push(mesh.name);
      }
      // the node's extras are the identity of a mesh, with no need for the manifest
      const extras = meshes.map((m) => m.userData);
      return { count: meshes.length, failed, picked, extras };
    });
    expect(result.count).toBe(50);
    expect(result.failed).toEqual([]);
    expect(Object.keys(result.picked).length).toBe(50);
    // the head of a muscle is its own mesh; its muscle ID comes with it
    expect(result.picked["ta2-2464-l-short-head-of-biceps-brachii"]).toBe(
      "ta2-2464",
    );
    expect(result.picked["ta2-2457-l"]).toBe("ta2-2457");
    for (const e of result.extras) {
      expect(e.layer).toBe("muscles");
      expect(e.side).toBe("l");
      expect(e.state).toBe("from-model");
      expect(typeof e.originalName).toBe("string");
    }
  });

  test("one material for each layer, and a highlight on one mesh leaves the others alone", async ({
    page,
  }) => {
    await openTestDocument(page);
    await loadEverything(page);
    const result = await page.evaluate(() => {
      const w = window as unknown as Record<string, Loose>;
      const { manifest, gltfs } = w;
      const perLayer: Record<string, number> = {};
      const meshesOf: Record<string, Loose[]> = {};
      manifest.files.forEach((f: { layer: string }, i: number) => {
        const set = new Set<unknown>();
        meshesOf[f.layer] = [];
        gltfs[i].scene.traverse((o: Loose) => {
          if (o.isMesh) {
            set.add(o.material);
            meshesOf[f.layer]?.push(o);
          }
        });
        perLayer[f.layer] = set.size;
      });
      const [first, second] = meshesOf.muscles ?? [];
      const before = second.material.emissive.getHex();
      first.material = first.material.clone();
      first.material.emissive.set(0xffffff);
      let hasMap = false;
      for (const l of Object.values(meshesOf))
        for (const m of l) if ((m as Loose).material.map) hasMap = true;
      return {
        perLayer,
        shared: first.material !== second.material,
        otherUnchanged: second.material.emissive.getHex() === before,
        hasMap,
      };
    });
    expect(result.perLayer).toEqual({
      muscles: 1,
      bones: 1,
      context: 1,
      attachments: 1,
    });
    expect(result.shared).toBe(true);
    expect(result.otherUnchanged).toBe(true);
    expect(result.hasMap).toBe(false);
  });

  test("the tendon of a head is a vertex attribute with a clean border", async ({
    page,
  }) => {
    await openTestDocument(page);
    await loadEverything(page);
    const result = await page.evaluate(() => {
      const w = window as unknown as Record<string, Loose>;
      const { manifest, gltfs } = w;
      const id = "ta2-2464-l-short-head-of-biceps-brachii";
      const m = manifest.meshes.find((x: { id: string }) => x.id === id);
      const mesh = gltfs[m.file].scene.getObjectByName(id);
      const attr = mesh.geometry.attributes._tendon;
      const index = mesh.geometry.index;
      let flagged = 0;
      let mixed = 0;
      for (let t = 0; t < index.count; t += 3) {
        const v = [0, 1, 2].map((k) => attr.getX(index.getX(t + k)));
        if (v[0] !== v[1] || v[0] !== v[2]) mixed++;
        if (v[0] > 0.5) flagged++;
      }
      const values = new Set<number>();
      for (let i = 0; i < attr.count; i++) values.add(attr.getX(i));
      // a muscle whose model has no tendon faces has the attribute with zeros only
      const supra =
        gltfs[m.file].scene.getObjectByName("ta2-2457-l").geometry.attributes
          ._tendon;
      let supraSum = 0;
      for (let i = 0; i < supra.count; i++) supraSum += supra.getX(i);
      return {
        values: [...values].sort(),
        flagged,
        mixed,
        expected: m.tendonTriangles,
        supraSum,
        normals:
          mesh.geometry.attributes.normal.count ===
          mesh.geometry.attributes.position.count,
      };
    });
    expect(result.values).toEqual([0, 1]);
    expect(result.mixed).toBe(0);
    expect(result.flagged).toBe(result.expected);
    expect(result.flagged).toBeGreaterThan(100);
    expect(result.supraSum).toBe(0);
    expect(result.normals).toBe(true);
  });

  test("every attachment area is on the left, touches a bone of the limb, and the two muscles without a mesh have none", async ({
    page,
  }) => {
    await openTestDocument(page);
    await loadEverything(page);
    const result = await page.evaluate(() => {
      const w = window as unknown as Record<string, Loose>;
      const { THREE, manifest, gltfs } = w;
      const areaFile = manifest.files.findIndex(
        (f: { layer: string }) => f.layer === "attachments",
      );
      const wrong: string[] = [];
      let count = 0;
      gltfs[areaFile].scene.traverse((o: Loose) => {
        if (!o.isMesh) return;
        count++;
        const box = new THREE.Box3().setFromObject(o);
        if ((box.min.x + box.max.x) / 2 <= 0.002) wrong.push(o.name);
      });
      const bones = new Set(
        manifest.meshes
          .filter((m: { layer: string }) => m.layer === "bones")
          .map((m: { id: string }) => m.id),
      );
      const noBone = manifest.meshes
        .filter(
          (m: { layer: string; bone: string }) =>
            m.layer === "attachments" && !bones.has(m.bone),
        )
        .map((m: { id: string }) => m.id);
      const missing = manifest.muscles.filter(
        (m: { state: string }) => m.state === "missing",
      );
      const inScene = missing.map((m: { id: string }) =>
        manifest.meshes.some((x: { muscleId?: string }) => x.muscleId === m.id),
      );
      const held = manifest.withheld.map((x: { name: string }) => x.name);
      const present: string[] = [];
      const reviewed: string[] = [];
      for (const gltf of gltfs)
        gltf.scene.traverse((o: Loose) => {
          if (
            o.userData?.originalName &&
            held.includes(o.userData.originalName)
          )
            present.push(o.userData.originalName);
          if (
            o.userData?.layer === "attachments" &&
            o.userData.review !== "unreviewed"
          )
            reviewed.push(o.userData.id);
        });
      return {
        count,
        present,
        reviewed,
        wrong,
        noBone,
        missing: missing.map((m: { id: string }) => m.id),
        inScene,
      };
    });
    expect(result.count).toBe(61);
    expect(result.wrong).toEqual([]);
    expect(result.present).toEqual([]);
    // no area is reviewed yet, so a viewer must not show any to a learner
    expect(result.reviewed).toEqual([]);
    expect(result.noBone).toEqual([]);
    expect(result.missing).toEqual(["ta2-2475", "ta2-2520"]);
    expect(result.inScene).toEqual([false, false]);
  });
});
