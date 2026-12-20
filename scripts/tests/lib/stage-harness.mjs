// The real Stage and the real OrbitControls, with a renderer that draws nothing and small synthetic meshes, so that
// the stage's rules can be tested in node without a browser.
import "./ts-resolve.mjs";
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Texture,
} from "three";

const { Stage } = await import("../../../src/components/viewer/stage.ts");

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class FakeElement extends EventTarget {
  style = {};
  ownerDocument = new EventTarget();
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() {
    return true;
  }
  getBoundingClientRect() {
    return {
      left: 0,
      top: 0,
      right: 1024,
      bottom: 768,
      width: 1024,
      height: 768,
    };
  }
}

export function fire(el, type, props = {}) {
  const e = new Event(type, { cancelable: true, bubbles: true });
  Object.assign(e, {
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    buttons: 1,
    clientX: 0,
    clientY: 0,
    ctrlKey: false,
    deltaY: 0,
    deltaMode: 0,
    ...props,
  });
  el.dispatchEvent(e);
  return e;
}

/**
 * `model` lists boxes: { id, layer: "muscles" | "bones" | "context", muscleId?, at: [x,y,z], size: [w,h,d] }.
 * Muscle ids are the ids of boxes with layer "muscles" (one mesh each, named like the muscle).
 */
export function makeRig(model, options = {}) {
  const el = new FakeElement();
  const calls = {
    render: [],
    compile: 0,
    readPixels: 0,
    targets: 0,
    onFree: 0,
  };
  let reduced = options.reduced ?? false;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1024 / 768, 0.05, 12);
  const renderer = {
    domElement: el,
    toneMapping: 0,
    toneMappingExposure: 1,
    shadowMap: { enabled: false, type: 0, autoUpdate: true },
    info: { memory: { geometries: 0, textures: 0 } },
    getPixelRatio: () => 1,
    compileAsync:
      options.compile ??
      (async () => {
        calls.compile++;
      }),
    getClearColor: (c) => c,
    getClearAlpha: () => 0,
    getRenderTarget: () => null,
    setRenderTarget() {},
    setClearColor() {},
    clear() {},
    render(sc) {
      // What the id picture would draw: the meshes that are switched on at the moment of drawing.
      const drawn = [];
      sc.traverseVisible((o) => {
        if (o.isMesh && o.userData.layer)
          drawn.push({ name: o.name, opacity: o.__opacityAtDraw });
      });
      calls.render.push(drawn.map((d) => d.name));
    },
    readRenderTargetPixels(rt, x, y, w, h, buf) {
      calls.readPixels++;
      options.pixels?.(buf, w, h);
    },
  };
  const meshesOf = (layer) => model.filter((m) => m.layer === layer);
  const layers = ["muscles", "bones", "context"].filter(
    (l) => meshesOf(l).length,
  );
  const manifest = {
    files: layers.map((l) => ({ path: `${l}.glb`, layer: l, bytes: 100 })),
    meshes: model.map((m) => ({
      id: m.id,
      layer: m.layer,
      file: layers.indexOf(m.layer),
      ...(m.layer === "muscles" ? { muscleId: m.muscleId ?? m.id } : {}),
      bounds: {
        min: m.at.map((v, i) => v - m.size[i] / 2),
        max: m.at.map((v, i) => v + m.size[i] / 2),
      },
    })),
    muscles: [
      ...new Set(meshesOf("muscles").map((m) => m.muscleId ?? m.id)),
    ].map((id) => ({
      id,
      state: "from-model",
      meshes: meshesOf("muscles")
        .filter((m) => (m.muscleId ?? m.id) === id)
        .map((m) => m.id),
    })),
  };
  const stage = new Stage({
    renderer,
    scene,
    camera,
    invalidate() {},
    reducedMotion: () => reduced,
    onFree: () => calls.onFree++,
    environment: () => new Texture(),
    loadFile: async (url) => {
      if (options.fail?.(url)) throw new Error("refused");
      await options.hold?.(url);
      const layer = url.split("/").pop().replace(".glb", "");
      const g = new Group();
      for (const m of meshesOf(layer)) {
        const mesh = new Mesh(
          new BoxGeometry(...m.size),
          new MeshStandardMaterial(),
        );
        mesh.name = m.id;
        mesh.position.set(...m.at);
        if (m.layer === "muscles") mesh.userData.muscleId = m.muscleId ?? m.id;
        g.add(mesh);
      }
      return { scene: g };
    },
  });
  stage.setSize(1024, 768);
  camera.updateMatrixWorld();
  return {
    stage,
    el,
    scene,
    camera,
    renderer,
    calls,
    manifest,
    setReduced: (v) => {
      reduced = v;
    },
    /** Loads the synthetic model and returns once the stage says it is ready. */
    async load() {
      await stage.load(manifest, () => {});
    },
    /** Frames of 16 ms until nothing moves (at most `max`). */
    run(frames = 600, dt = 1 / 60) {
      let n = 0;
      while (n++ < frames && stage.tick(dt));
      return n;
    },
    azimuth() {
      const p = camera.position.clone().sub(stage.controls.target);
      return Math.atan2(p.x, p.z);
    },
    distance() {
      return camera.position.distanceTo(stage.controls.target);
    },
  };
}
