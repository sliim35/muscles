// The 3D stage of the atlas: lights, materials, the model files, picking and the camera. Plain three.js, no React,
// so that React only decides what is selected and hidden and this file decides how it looks and moves.
// Spec: docs/specs/7-viewer.md. The files and their rules: docs/specs/6-arm-export.md.
import {
  AgXToneMapping,
  BackSide,
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  LinearSRGBColorSpace,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  type Object3D,
  PCFShadowMap,
  type PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShaderMaterial,
  Spherical,
  type Texture,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  filesToLoad,
  LOADED_LAYERS,
  type Manifest,
  manifestProblems,
} from "./data";
import { angleDelta, corners, damp, fitDistance, glideShare } from "./framing";
import { depthOf, inFrustum } from "./pick";
import { isShown } from "./state";

export type ViewName = "front" | "back" | "left" | "right";
/** Left is +X and the front is +Z (docs/specs/6-arm-export.md, "Coordinates"). The camera stands on the named side. */
export const VIEW_AZIMUTH: Record<ViewName, number> = {
  front: 0,
  left: Math.PI / 2,
  back: Math.PI,
  right: -Math.PI / 2,
};
const START_POLAR = 1.5;
/** The closest the camera stands when it frames one muscle, in metres. */
const MIN_CLOSE = 0.7;

export type Subject = { kind: "region" } | { kind: "muscle"; id: string };

export interface StageOptions {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  /** Asks for one more frame. */
  invalidate: () => void;
  reducedMotion: () => boolean;
  /** The learner turned the camera with the pointer. */
  onFree: () => void;
  /** For tests: the reflections (the default builds them with the renderer). */
  environment?: (renderer: WebGLRenderer) => Texture;
  /** For tests: how a model file is fetched (the default is the glTF loader). */
  loadFile?: (
    url: string,
    onProgress: (e: { loaded: number }) => void,
  ) => Promise<{ scene: Object3D }>;
}

export interface Layout {
  /** How far the model's middle sits right of the middle of the stage, as a share of its width. */
  shiftX: number;
  /** And below it, in pixels (a header lies over the top of the stage). */
  shiftY: number;
  /** How much of the stage height a chosen muscle fills. */
  muscleFill: number;
  regionFill: number;
  /** The share of the stage width that is free of text, where the model may stand. */
  freeWidth: number;
}

type Layer = "muscles" | "bones" | "context";

const COLOURS = {
  // Dark neutral stone, so that one living muscle is the only warm thing on the stage.
  muscle: ["#45342d", "#7c7168"],
  selected: ["#e2472c", "#f8ecd8"],
  dim: ["#181412", "#262020"],
  bone: "#2e2926",
  context: "#1f1c1a",
};

/** A standard material whose tendon faces (attribute `_tendon`, 1 on tendon) take the second colour. */
function tendonMaterial(
  colour: string,
  tendon: string,
  roughness: number,
  envMapIntensity: number,
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: colour,
    roughness,
    metalness: 0,
    envMapIntensity,
  });
  const tendonColour = new Color(tendon);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tendonColor = { value: tendonColour };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float _tendon;\nvarying float vTendon;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvTendon = _tendon;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vTendon;\nuniform vec3 tendonColor;",
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, tendonColor, step(0.5, vTendon));",
      );
  };
  material.customProgramCacheKey = () => "tendon";
  return material;
}

/** A pale line around the silhouette of the chosen muscle: the back faces, pushed outwards on the screen. */
function outlineMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    uniforms: {
      viewport: { value: new Vector2(1, 1) },
      width: { value: 1.3 },
    },
    vertexShader: `
      uniform vec2 viewport;
      uniform float width;
      void main() {
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vec2 dir = (projectionMatrix * vec4(n, 0.0)).xy;
        float len = length(dir);
        dir = len > 1e-5 ? dir / len : vec2(0.0);
        clip.xy += dir * clip.w * width * 2.0 / viewport;
        gl_Position = clip;
      }`,
    fragmentShader: `
      void main() { gl_FragColor = vec4(1.0, 0.42, 0.32, 1.0); }`,
  });
}

/** A few long light panels on a near black room, drawn once and turned into a reflection map. */
function studioEnvironment(renderer: WebGLRenderer): Texture {
  const room = new Scene();
  const panel = (
    w: number,
    h: number,
    colour: [number, number, number],
    position: [number, number, number],
  ) => {
    const material = new MeshBasicMaterial({
      color: new Color(...colour),
      toneMapped: false,
    });
    const mesh = new Mesh(new PlaneGeometry(w, h), material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(8, 2.2, [7, 6.8, 6.5], [-1, 5, 3]); // long softbox above and in front
  panel(1.6, 7, [4, 4, 4.2], [-5, 1, 3.5]); // tall strip front left
  panel(1.2, 7, [6, 2.9, 1.1], [5, 1, -4.5]); // warm strip behind right
  panel(10, 1.5, [0.9, 0.6, 0.4], [0, -4, 1]); // dim warm floor
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.04);
  const texture = target.texture;
  // The target is kept so that it can be freed with its texture.
  (texture as Texture & { userData: { target?: unknown } }).userData.target =
    target;
  generator.dispose();
  for (const child of room.children) {
    (child as Mesh).geometry.dispose();
    ((child as Mesh).material as Material).dispose();
  }
  return texture;
}

export class Stage {
  readonly camera: PerspectiveCamera;
  readonly controls: OrbitControls;
  manifest: Manifest | null = null;
  layout: Layout = {
    shiftX: 0,
    shiftY: 0,
    muscleFill: 0.42,
    regionFill: 0.86,
    freeWidth: 1,
  };
  subject: Subject = { kind: "region" };

  private readonly opts: StageOptions;
  private readonly rig = new Group();
  private readonly root = new Group();
  private environment: Texture | null = null;
  private readonly muscleMeshes = new Map<string, Mesh[]>();
  private readonly allMeshes: Mesh[] = [];
  private readonly outlines = new Map<Mesh, Mesh>();
  private readonly outline = outlineMaterial();
  private readonly mats: Record<
    "rest" | "selected" | "dim",
    MeshStandardMaterial
  >;
  private selected: string | null = null;
  /** Meshes that stand in front of the chosen muscle from every side, drawn faint so that it can be seen. */
  private ghost = new Set<Mesh>();
  private ghostFor: string | null = null;
  private readonly seen = new Map<string, Record<ViewName, number>>();
  private hidden = new Set<string>();
  private isolate = false;
  private goal: {
    target: Vector3;
    radius: number;
    theta: number;
    phi: number;
  } | null = null;
  private width = 1;
  private height = 1;
  private readonly raycaster = new Raycaster();
  private readonly anchorCache = new Map<string, Float32Array>();
  /** The files are in the scene. */
  loaded = false;
  /** Compiled, state applied by the screen and drawn once: only now the model is shown and picked. */
  ready = false;
  /** Asks for one more frame. */
  redraw() {
    this.opts.invalidate();
  }

  /** The screen has applied what the learner chose while the model loaded. */
  applied = false;
  /** A frame was drawn to the canvas after that: now the model is really on the screen. */
  presented = false;
  /** The context is lost: nothing is picked and no pin is shown until it is back. */
  lost = false;

  constructor(opts: StageOptions) {
    this.opts = opts;
    this.camera = opts.camera;
    const { renderer, scene } = opts;
    renderer.toneMapping = AgXToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;

    this.mats = {
      rest: tendonMaterial(
        COLOURS.muscle[0] as string,
        COLOURS.muscle[1] as string,
        0.62,
        0.45,
      ),
      selected: tendonMaterial(
        COLOURS.selected[0] as string,
        COLOURS.selected[1] as string,
        0.42,
        0.7,
      ),
      dim: tendonMaterial(
        COLOURS.dim[0] as string,
        COLOURS.dim[1] as string,
        0.7,
        0.3,
      ),
    };
    // A little self-light, so that the chosen muscle stays red and bright on its shadow side too.
    this.mats.selected.emissive
      .set(COLOURS.selected[0] as string)
      .multiplyScalar(0.45);

    // The light rig stands with the camera: whichever side the learner looks from, the key light is on its front.
    scene.add(this.root, this.rig, opts.camera);
    const sky = new HemisphereLight("#f4eee6", "#2b1f18", 0.22);
    const key = new DirectionalLight("#fff3e6", 2.5);
    key.position.set(-0.9, 1.1, 1.6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.004;
    const half = 0.6;
    Object.assign(key.shadow.camera, {
      left: -half,
      right: half,
      top: half,
      bottom: -half,
      near: 0.3,
      far: 4,
    });
    const rim = new DirectionalLight("#ff9a45", 4.2);
    rim.position.set(1.3, 0.7, -1.6);
    const fill = new DirectionalLight("#e9eef5", 0.55);
    fill.position.set(0.9, 0.1, 1.3);
    this.rig.add(sky, key, rim, fill);

    this.environment = (opts.environment ?? studioEnvironment)(renderer);
    scene.environment = this.environment;
    scene.environmentIntensity = 1;

    this.camera.position.set(0, 1.06, 2.4);
    this.controls = new OrbitControls(this.camera, renderer.domElement);
    const c = this.controls;
    c.enableDamping = true;
    c.enablePan = false;
    c.rotateSpeed = 0.7;
    c.zoomSpeed = 0.8;
    c.minDistance = 0.12;
    c.maxDistance = 4;
    c.minPolarAngle = 0.2;
    c.maxPolarAngle = Math.PI - 0.2;
    // Only the learner's own pointer ends a move to a named side: a press that stays put changes nothing, and the
    // camera's own movement (which also fires "change") is never taken for the learner's. Zooming, by wheel, pinch or
    // key, keeps the side as the goal and changes only the distance.
    c.addEventListener("start", () => {
      this.held = true;
    });
    c.addEventListener("end", () => {
      this.held = false;
      this.opts.invalidate();
    });
    c.addEventListener("change", () => {
      if (this.zooming && this.goal) this.goal.radius = this.distance();
      this.opts.invalidate();
    });
    const el = renderer.domElement;
    const down = new Map<number, { x: number; y: number }>();
    el.addEventListener("pointerdown", (e: PointerEvent) => {
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (down.size > 1) this.zooming = true;
    });
    el.addEventListener("pointermove", (e: PointerEvent) => {
      const from = down.get(e.pointerId);
      if (!from || down.size !== 1) return;
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) <= 3) return;
      // The pointer really moved: the learner turns the camera.
      if (this.goal || this.pendingView) {
        this.goal = null;
        this.pendingView = null;
      }
      this.opts.onFree();
      // Counted from here on, so that the signal is given once for each turn.
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    const up = (e: PointerEvent) => {
      down.delete(e.pointerId);
      if (down.size <= 1) this.zooming = false;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", () => {
      this.zooming = true;
      if (this.zoomTimer) clearTimeout(this.zoomTimer);
      this.zoomTimer = setTimeout(() => {
        this.zooming = false;
        this.zoomTimer = null;
      }, 200);
    });
    c.target.set(0.19, 1.06, 0);
    c.update();
  }

  /** The reflections live in video memory. A lost context empties them, so they are drawn again. */
  rebuildEnvironment() {
    this.freeEnvironment();
    this.environment = (this.opts.environment ?? studioEnvironment)(
      this.opts.renderer,
    );
    this.opts.scene.environment = this.environment;
    this.opts.invalidate();
  }

  setSize(width: number, height: number) {
    // The same size and layout again (a restored context, a re-render) changes nothing: the learner's view stays.
    const key = `${width}x${height}:${this.layout.shiftX}:${this.layout.shiftY}:${this.layout.freeWidth}`;
    if (key === this.sizeKey) return;
    this.sizeKey = key;
    this.width = width;
    this.height = height;
    const w = width;
    const h = height;
    const dx = -this.layout.shiftX * w;
    const dy = -this.layout.shiftY;
    if (dx === 0 && dy === 0) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, dx, dy, w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const dpr = this.opts.renderer.getPixelRatio();
    this.outline.uniforms.viewport?.value.set(w * dpr, h * dpr);
    if (this.outline.uniforms.width)
      this.outline.uniforms.width.value = 1.3 * dpr;
    if (this.loaded)
      this.frame(this.subject, { instant: true, keepAngles: true });
    this.opts.invalidate();
  }

  async load(
    manifest: Manifest,
    onProgress: (loaded: number, total: number) => void,
  ) {
    const problems = manifestProblems(manifest);
    if (problems.length > 0)
      throw new Error(`the model manifest cannot be used: ${problems[0]}`);
    this.manifest = manifest;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const fetchFile =
      this.opts.loadFile ??
      ((url, onProgress) => loader.loadAsync(url, onProgress));
    const keep = new Set(filesToLoad(manifest.files));
    const wanted = manifest.files
      .map((f, i) => ({ f, i }))
      .filter(({ f }) => keep.has(f));
    const total = wanted.reduce((sum, { f }) => sum + f.bytes, 0);
    const got = new Map<number, number>();
    const gltfs = await Promise.all(
      wanted.map(({ f, i }) =>
        fetchFile(`/models/${f.path}`, (e) => {
          // Late answers of a failed or discarded attempt are ignored.
          if (this.over) return;
          got.set(i, Math.min(e.loaded, f.bytes));
          let sum = 0;
          for (const v of got.values()) sum += v;
          onProgress(sum, total);
        }),
      ),
    );
    if (this.over) throw new Error("stage discarded");
    this.contextCache = null;
    wanted.forEach(({ f }, k) => {
      const layer = f.layer as Layer;
      const gltf = gltfs[k];
      if (!gltf) return;
      gltf.scene.traverse((node: Object3D) => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        mesh.userData.layer = layer;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const old = mesh.material as Material;
        old.dispose();
        mesh.material =
          layer === "muscles"
            ? this.mats.rest
            : layer === "bones"
              ? this.boneMaterial
              : this.contextMaterial.clone();
        this.allMeshes.push(mesh);
        if (layer === "muscles") {
          const id = mesh.userData.muscleId as string;
          const list = this.muscleMeshes.get(id) ?? [];
          list.push(mesh);
          this.muscleMeshes.set(id, list);
        }
      });
      this.root.add(gltf.scene);
    });
    this.root.updateMatrixWorld(true);
    // Every mesh the manifest promises must be in the files.
    const have = new Set(this.allMeshes.map((m) => m.name));
    const lacking = keep.size
      ? manifest.meshes.filter(
          (m) =>
            (LOADED_LAYERS as readonly string[]).includes(m.layer) &&
            !have.has(m.id),
        )
      : [];
    if (lacking.length > 0)
      throw new Error(
        `the model files lack ${lacking.length} meshes (${lacking[0]?.id})`,
      );
    this.loaded = true;
    this.applyState();
    this.frame(this.subject, { instant: true, view: "front" });
    // Shaders are built before the learner sees the first picture.
    await this.opts.renderer.compileAsync(this.opts.scene, this.camera);
    // After every wait a discarded stage does nothing more.
    if (this.over) throw new Error("stage discarded");
    // The flat-colour picture used to find the pin is drawn once now, so that its shader is not built on the
    // first muscle the learner chooses.
    this.drawIds();
    this.ready = true;
    this.opts.invalidate();
  }

  private sizeKey = "";
  private wasMoving = false;
  private readonly ghostMuscle = new MeshStandardMaterial({
    color: "#2b2623",
    transparent: true,
    opacity: 0.12,
    roughness: 0.6,
    depthWrite: false,
  });
  private readonly ghostBone = new MeshStandardMaterial({
    color: COLOURS.bone,
    transparent: true,
    opacity: 0.12,
    roughness: 0.6,
    depthWrite: false,
  });
  private boneMaterial = new MeshStandardMaterial({
    color: COLOURS.bone,
    roughness: 0.6,
    metalness: 0,
    envMapIntensity: 0.4,
  });
  private contextMaterial = new MeshStandardMaterial({
    transparent: true,
    color: COLOURS.context,
    roughness: 0.75,
    metalness: 0,
    envMapIntensity: 0.2,
  });

  // ---- what is shown ----

  setState(selected: string | null, hidden: Set<string>, isolate: boolean) {
    // Every change of what is visible starts a new search for the pin, though the camera stands still.
    const shownBefore = this.shownKey;
    this.selected = selected;
    this.hidden = hidden;
    this.isolate = isolate;
    this.applyState();
    if (this.shownKey !== shownBefore) {
      // What is visible changed: the fade and the pin are worked out again, though the camera stands still.
      this.visRev++;
      this.fadeSig = "";
      this.touchPin();
    }
    this.opts.invalidate();
  }

  /** Counts the changes of what is visible, so that the per-frame work compares one number. */
  private visRev = 0;

  private get shownKey(): string {
    return `${this.selected}|${this.isolate}|${[...this.hidden].sort()}`;
  }

  /** Bones too can lie in front of a deep muscle. */
  private applyBones() {
    for (const mesh of this.allMeshes)
      if (mesh.userData.layer === "bones")
        mesh.material = this.isGhost(mesh) ? this.ghostBone : this.boneMaterial;
  }

  isVisible(id: string): boolean {
    return isShown(id, {
      selected: this.selected,
      hidden: this.hidden,
      isolate: this.isolate,
    });
  }

  visibleMuscles(): string[] {
    return [...this.muscleMeshes.keys()].filter((id) => this.isVisible(id));
  }

  /** Muscles with a mesh that is really switched on in the scene (not the intended state; for the tests). */
  drawnMuscles(): string[] {
    return [...this.muscleMeshes]
      .filter(([, meshes]) => meshes.some((m) => m.visible))
      .map(([id]) => id);
  }

  /** What the scene holds: lights, groups under the scene and the allocated resources (for the tests). */
  inventory() {
    const scene = this.opts.scene;
    let lights = 0;
    scene.traverse((o: Object3D) => {
      if ((o as { isLight?: boolean }).isLight) lights++;
    });
    const info = this.opts.renderer.info;
    return {
      lights,
      groups: scene.children.filter((c: Object3D) => c.type === "Group").length,
      children: scene.children.length,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
    };
  }

  /** How much of a muscle can be seen from each side, 0 to 1 (worked out when it was first chosen). */
  viewScores(id: string) {
    return this.seen.get(id);
  }

  /** Names of the meshes drawn faint (for the tests). */
  ghosts(): string[] {
    const faded = this.allMeshes.filter((m) => this.isFaded(m));
    const ghost =
      this.selected !== null && this.ghostFor === this.selected
        ? [...this.ghost]
        : [];
    return [...faded, ...ghost].map((m) => m.name);
  }

  private applyState() {
    this.applyBones();
    for (const [id, meshes] of this.muscleMeshes) {
      const visible = this.isVisible(id);
      const chosen = this.selected === id;
      const spotlight = this.selected !== null && this.isVisible(this.selected);
      for (const mesh of meshes) {
        mesh.visible = visible;
        mesh.material = this.isGhost(mesh)
          ? this.ghostMuscle
          : !spotlight
            ? this.mats.rest
            : chosen
              ? this.mats.selected
              : this.mats.dim;
        const line = this.outlineOf(mesh);
        line.visible = chosen && visible;
      }
    }
  }

  /** A rib or vertebra drawn almost clear because it stands in front of the chosen muscle: it is not picked. */
  private isFaded(mesh: Mesh): boolean {
    return (
      mesh.userData.layer === "context" &&
      (mesh.material as MeshStandardMaterial).opacity < 0.5
    );
  }

  private isGhost(mesh: Mesh): boolean {
    // Covers are drawn faint only while the muscle they cover is on the stage.
    return (
      this.ghostFor !== null &&
      this.ghostFor === this.selected &&
      this.isVisible(this.ghostFor) &&
      this.ghost.has(mesh)
    );
  }

  private outlineOf(mesh: Mesh): Mesh {
    let line = this.outlines.get(mesh);
    if (!line) {
      line = new Mesh(mesh.geometry, this.outline);
      line.visible = false;
      line.castShadow = false;
      line.receiveShadow = false;
      line.raycast = () => {};
      mesh.add(line);
      this.outlines.set(mesh, line);
    }
    return line;
  }

  // ---- the camera ----

  boxOf(subject: Subject): Box3 {
    const box = new Box3();
    const manifest = this.manifest;
    if (!manifest) return box;
    const add = (min: number[], max: number[]) => {
      box.expandByPoint(new Vector3(...(min as [number, number, number])));
      box.expandByPoint(new Vector3(...(max as [number, number, number])));
    };
    if (subject.kind === "muscle") {
      for (const m of manifest.meshes)
        if (m.layer === "muscles" && m.muscleId === subject.id)
          add(m.bounds.min, m.bounds.max);
    } else {
      for (const m of manifest.meshes)
        if (m.layer === "muscles" || m.layer === "bones")
          add(m.bounds.min, m.bounds.max);
    }
    return box;
  }

  /** Moves the camera to show a subject, from a named side or from where it stands now. */
  frame(
    subject: Subject,
    opts: { view?: ViewName; instant?: boolean; keepAngles?: boolean } = {},
  ) {
    this.subject = subject;
    const box = this.boxOf(subject);
    if (box.isEmpty()) return;
    const target = box.getCenter(new Vector3());
    const now = new Spherical().setFromVector3(
      this.camera.position.clone().sub(this.controls.target),
    );
    const theta = opts.view ? VIEW_AZIMUTH[opts.view] : now.theta;
    const phi = opts.view ? START_POLAR : opts.keepAngles ? now.phi : now.phi;
    const direction = new Vector3().setFromSpherical(
      new Spherical(1, phi, theta),
    );
    const fill =
      subject.kind === "region"
        ? this.layout.regionFill
        : this.layout.muscleFill;
    // Once the files are loaded, the vertices of the muscle decide, not the corners of its box.
    const real = subject.kind === "muscle" ? this.pointsOf(subject.id) : null;
    const points = real
      ? (function* () {
          for (let i = 0; i < real.length; i += 6)
            yield new Vector3(real[i], real[i + 1], real[i + 2]);
        })()
      : corners(box);
    const far = fitDistance(
      points,
      target,
      direction,
      new Vector3(0, 1, 0),
      this.camera.fov,
      this.camera.aspect,
      fill,
      this.layout.freeWidth * (subject.kind === "muscle" ? 0.5 : 0.85),
    );
    // A small muscle is not shown from closer than this: the neighbours stay in the picture.
    const radius = subject.kind === "muscle" ? Math.max(far, MIN_CLOSE) : far;
    this.goal = { target, radius, theta, phi };
    this.pendingView = opts.view ?? (opts.keepAngles ? this.pendingView : null);
    if (opts.instant || this.opts.reducedMotion()) {
      this.step(1, true);
      this.goal = null;
      this.pendingView = null;
    }
    this.opts.invalidate();
  }

  /**
   * Chooses where to look at a muscle from. For each of the four sides it counts how many of 64 points spread over
   * the muscle's surface can be seen from outside (a ray along the view that meets the muscle first). The current
   * side is kept if the muscle is clearly visible from it. If it is visible from no side, whatever stands in front
   * of it from the best side is drawn faint. Worked out from the loaded geometry, once per muscle.
   */
  focusMuscle(
    id: string,
    current: ViewName | null,
    lock = false,
  ): ViewName | null {
    const meshes = this.muscleMeshes.get(id);
    const points = this.pointsOf(id);
    this.ghost = new Set();
    this.ghostFor = null;
    if (!meshes || !points) {
      this.frame({ kind: "muscle", id });
      return current;
    }
    const blockers = this.allMeshes.filter(
      (m) => m.userData.layer !== "context",
    );
    const count = points.length / 6;
    const samples: Vector3[] = [];
    const normals: Vector3[] = [];
    const step = Math.max(1, Math.floor(count / 64));
    for (let k = 0; k < count && samples.length < 64; k += step) {
      samples.push(
        new Vector3(
          points[k * 6] as number,
          points[k * 6 + 1] as number,
          points[k * 6 + 2] as number,
        ),
      );
      normals.push(
        new Vector3(
          points[k * 6 + 3] as number,
          points[k * 6 + 4] as number,
          points[k * 6 + 5] as number,
        ),
      );
    }
    const score = (dir: Vector3, covers?: Set<Mesh>): number => {
      let seen = 0;
      const origin = new Vector3();
      const away = dir.clone().negate();
      samples.forEach((p, i) => {
        if ((normals[i] as Vector3).dot(dir) < 0.1) return;
        origin.copy(p).addScaledVector(dir, 3);
        this.raycaster.set(origin, away);
        const hit = this.raycaster.intersectObjects(blockers, false)[0];
        if (!hit) return;
        if (hit.object.userData.muscleId === id) seen++;
        else covers?.add(hit.object as Mesh);
      });
      return seen / samples.length;
    };
    const dirOf = (theta: number) =>
      new Vector3().setFromSpherical(new Spherical(1, START_POLAR, theta));
    let scores = this.seen.get(id);
    if (!scores) {
      scores = { front: 0, back: 0, left: 0, right: 0 };
      for (const v of Object.keys(VIEW_AZIMUTH) as ViewName[])
        scores[v] = score(dirOf(VIEW_AZIMUTH[v]));
      this.seen.set(id, scores);
    }
    let best: ViewName = "front";
    for (const v of Object.keys(scores) as ViewName[])
      if ((scores[v] as number) > (scores[best] as number)) best = v;
    const bestScore = scores[best] as number;
    let here: number;
    if (current) here = scores[current] as number;
    else {
      const dir = this.camera.position
        .clone()
        .sub(this.controls.target)
        .normalize();
      here = score(dir);
    }
    // A side the learner asked for, and the camera is still on its way there (or the model was still loading when it
    // was asked for), wins over the side that shows the muscle best.
    const asked = this.pendingView ?? (lock ? current : null);
    const keep = here >= 0.1 && here >= 0.9 * bestScore;
    const view = asked ?? (keep ? current : best);
    const shownFrom = view ?? best;
    if ((scores[shownFrom] as number) < 0.08) {
      const covers = new Set<Mesh>();
      score(dirOf(VIEW_AZIMUTH[shownFrom]), covers);
      this.ghost = covers;
      this.ghostFor = id;
    }
    this.applyState();
    this.frame({ kind: "muscle", id }, view ? { view } : {});
    return view;
  }

  /** Moves the camera along its line of sight, within the limits of the controls. */
  zoom(factor: number) {
    const c = this.controls;
    const offset = this.camera.position.clone().sub(c.target);
    const length = Math.min(
      c.maxDistance,
      Math.max(c.minDistance, offset.length() * factor),
    );
    // A move to a named side goes on: only its distance changes.
    if (this.goal) this.goal.radius = length;
    this.camera.position.copy(c.target).add(offset.setLength(length));
    c.update();
    this.opts.invalidate();
  }

  /** Looks from a side at the same subject. */
  look(view: ViewName, instant = false) {
    this.frame(this.subject, { view, instant });
  }

  get busy(): boolean {
    return this.goal !== null || this.pinPending;
  }

  private step(dt: number, snap = false) {
    const g = this.goal;
    if (!g) return;
    const c = this.controls;
    const lambda = 7;
    const now = new Spherical().setFromVector3(
      this.camera.position.clone().sub(c.target),
    );
    const k = (a: number, b: number) => (snap ? b : damp(a, b, lambda, dt));
    c.target.set(
      k(c.target.x, g.target.x),
      k(c.target.y, g.target.y),
      k(c.target.z, g.target.z),
    );
    const radius = k(now.radius, g.radius);
    const theta = snap
      ? g.theta
      : now.theta + damp(0, angleDelta(now.theta, g.theta), lambda, dt);
    const phi = k(now.phi, g.phi);
    this.camera.position
      .setFromSpherical(new Spherical(radius, phi, theta))
      .add(c.target);
    const near =
      Math.abs(radius - g.radius) < g.radius * 1e-3 &&
      Math.abs(angleDelta(theta, g.theta)) < 2e-3 &&
      Math.abs(phi - g.phi) < 2e-3 &&
      c.target.distanceTo(g.target) < 2e-4;
    if (near) {
      c.target.copy(g.target);
      this.camera.position
        .setFromSpherical(new Spherical(g.radius, g.phi, g.theta))
        .add(g.target);
      this.goal = null;
      this.pendingView = null;
    }
  }

  /** One rendered frame's work. Returns true while something still moves, so that the next frame is asked for. */
  tick(dt: number): boolean {
    // Less motion switched on during a move ends the move at once.
    if (this.goal && this.opts.reducedMotion()) {
      this.step(1, true);
      this.goal = null;
      this.pendingView = null;
    }
    this.step(dt);
    // A frame of no length changes nothing and does not end a glide.
    if (dt <= 0) return this.wasMoving || this.goal !== null;
    // The preference for less motion is read at every frame, so that a change in the system is followed.
    this.controls.enableDamping = !this.opts.reducedMotion();
    this.controls.dampingFactor = glideShare(dt);
    const moved = this.controls.update();
    // When the glide has died down, what is left of it is applied at once, so that a later frame (asked for by
    // something else) cannot move the camera a little more.
    if (!moved && this.wasMoving) {
      const damping = this.controls.enableDamping;
      this.controls.enableDamping = false;
      this.controls.update();
      this.controls.enableDamping = damping;
    }
    this.wasMoving = moved;
    const fading = this.fade(Math.min(dt, 0.1));
    // The light rig stays with the view.
    this.rig.position.copy(this.controls.target);
    this.rig.quaternion.copy(this.camera.quaternion);
    const spherical = new Spherical().setFromVector3(
      this.camera.position.clone().sub(this.controls.target),
    );
    this.opts.scene.environmentRotation.y = spherical.theta;
    return moved || fading || this.goal !== null;
  }

  // ---- picking and labels ----

  /** The first thing under a point of the stage, as the learner sees it. Hidden meshes do not count. */
  pick(
    clientX: number,
    clientY: number,
  ): { layer: Layer; muscleId: string | null } | null {
    if (!this.ready || this.over || this.lost) return null;
    const rect = this.opts.renderer.domElement.getBoundingClientRect();
    const ndc = new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1),
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    // Nothing in front of the near plane is picked: the learner cannot see it (judged by depth, below).
    const live = this.allMeshes.filter(
      (m) => m.visible && !this.isGhost(m) && !this.isFaded(m),
    );
    this.camera.updateMatrixWorld();
    const view = this.camera.matrixWorldInverse.elements;
    const hit = inFrustum(
      this.raycaster.intersectObjects(live, false).map((h) => ({
        ...h,
        depth: depthOf(h.point, view),
      })),
      this.camera.near,
      this.camera.far,
    )[0];
    if (!hit) return null;
    const layer = hit.object.userData.layer as Layer;
    return {
      layer,
      muscleId:
        layer === "muscles" ? (hit.object.userData.muscleId as string) : null,
    };
  }

  /** World positions and normals of a muscle's vertices, six numbers each. Null before its file is loaded. */
  private pointsOf(id: string): Float32Array | null {
    const meshes = this.muscleMeshes.get(id);
    if (!meshes) return null;
    let points = this.anchorCache.get(id);
    if (!points) {
      const list: number[] = [];
      const v = new Vector3();
      const n = new Vector3();
      for (const mesh of meshes) {
        const pos = mesh.geometry.getAttribute("position");
        const nor = mesh.geometry.getAttribute("normal");
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
          n.fromBufferAttribute(nor, i).transformDirection(mesh.matrixWorld);
          list.push(v.x, v.y, v.z, n.x, n.y, n.z);
        }
      }
      points = new Float32Array(list);
      this.anchorCache.set(id, points);
    }
    return points;
  }

  /**
   * Where the label of a muscle points. While the camera moves nothing is searched: one 3D point on the muscle is
   * only projected. When the view is let go and has stood still for 120 ms, the point is looked for once: the scene is drawn into
   * a small off-screen picture with one flat colour for each mesh, and the pixels are read back. Those of this
   * muscle are the points the learner can really see; the dot goes on the one nearest to the middle of them, with
   * a margin around it. One ray then turns that pixel into a point of the model. If no pixel of the muscle can be
   * seen, the middle of its box is used and `behind` is true.
   */
  anchor(id: string): { x: number; y: number; behind: boolean } | null {
    if (!this.ready || this.over || this.lost || !this.isVisible(id))
      return null;
    if (this.pinId !== id) {
      this.pinId = id;
      this.pinPoint = null;
      this.touchPin();
    }
    const sig = `${this.signature()}|${this.ghostFor}|${this.visRev}`;
    if (sig !== this.pinSig) {
      this.pinSig = sig;
      this.touchPin();
    }
    if (this.pinDirty) {
      const rested =
        !this.held &&
        this.goal === null &&
        performance.now() - this.pinChanged >= 120;
      if (rested) this.findPin(id);
      // While the learner holds the view there is nothing to wait for: the release asks for a frame.
      else if (!this.held && this.pinTimer === null) {
        this.pinTimer = setTimeout(() => {
          this.pinTimer = null;
          this.opts.invalidate();
        }, 130);
      }
    }
    if (!this.pinPoint) return null;
    const ndc = this.pinPoint.clone().project(this.camera);
    return {
      x: ((ndc.x + 1) / 2) * this.width,
      y: ((1 - ndc.y) / 2) * this.height,
      behind: this.pinBehind,
    };
  }

  /** The camera and the size, as a string: it changes when the picture does. */
  private signature(): string {
    const e = this.camera.matrixWorldInverse.elements;
    return `${e[0]?.toFixed(4)}${e[5]?.toFixed(4)}${e[10]?.toFixed(4)}${e[12]?.toFixed(4)}${e[13]?.toFixed(4)}${e[14]?.toFixed(4)}${this.width}${this.height}`;
  }

  /** True from the press to the release of a drag, also while the pointer stands still. */
  private held = false;
  private zooming = false;
  private zoomTimer: ReturnType<typeof setTimeout> | null = null;
  /** The named side the camera is going to (a goal set by a view button or key), until it gets there or the learner turns it. */
  pendingView: ViewName | null = null;

  private distance(): number {
    return this.camera.position.distanceTo(this.controls.target);
  }

  private touchPin() {
    this.pinDirty = true;
    this.pinChanged = performance.now();
  }

  /** True while the pin waits for the view to come to rest. */
  get pinPending(): boolean {
    return (
      this.pinDirty &&
      this.selected !== null &&
      this.isVisible(this.selected) &&
      this.ready &&
      !this.over &&
      !this.lost
    );
  }

  private idMaterials = new Map<Mesh, MeshBasicMaterial>();
  private idTarget: WebGLRenderTarget | null = null;

  /** Draws the scene with a flat colour for each mesh into a small picture and returns the id of each pixel. */
  private drawIds(): { ids: Uint32Array; w: number; h: number; of: Mesh[] } {
    const renderer = this.opts.renderer;
    const w = Math.max(32, Math.round(this.width / 2));
    const h = Math.max(32, Math.round(this.height / 2));
    if (!this.idTarget) {
      this.idTarget = new WebGLRenderTarget(w, h, {
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        depthBuffer: true,
      });
    }
    this.idTarget.setSize(w, h);
    const of: Mesh[] = [];
    const saved: {
      mesh: Mesh;
      material: Material | Material[];
      visible: boolean;
    }[] = [];
    this.allMeshes.forEach((mesh, i) => {
      of[i + 1] = mesh;
      let m = this.idMaterials.get(mesh);
      if (!m) {
        m = new MeshBasicMaterial({ toneMapped: false });
        m.color.setRGB(
          ((i + 1) & 255) / 255,
          ((i + 1) >> 8) / 255,
          0,
          LinearSRGBColorSpace,
        );
        this.idMaterials.set(mesh, m);
      }
      // Decided before the material is replaced: a faded rib is told by its own material, not by the flat one.
      const shown = mesh.visible && !this.isGhost(mesh) && !this.isFaded(mesh);
      saved.push({ mesh, material: mesh.material, visible: mesh.visible });
      mesh.material = m;
      mesh.visible = shown;
      const line = this.outlines.get(mesh);
      if (line)
        saved.push({
          mesh: line,
          material: line.material,
          visible: line.visible,
        });
      if (line) line.visible = false;
    });
    const scene = this.opts.scene;
    const background = scene.background;
    const clear = new Color();
    renderer.getClearColor(clear);
    const alpha = renderer.getClearAlpha();
    const target = renderer.getRenderTarget();
    const auto = renderer.shadowMap.autoUpdate;
    const rig = this.rig.visible;
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(this.idTarget);
    renderer.clear();
    renderer.render(scene, this.camera);
    const bytes = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(this.idTarget, 0, 0, w, h, bytes);
    renderer.setRenderTarget(target);
    renderer.setClearColor(clear, alpha);
    renderer.shadowMap.autoUpdate = auto;
    this.rig.visible = rig;
    scene.background = background;
    for (const s of saved) {
      s.mesh.material = s.material as Material;
      s.mesh.visible = s.visible;
    }
    const ids = new Uint32Array(w * h);
    for (let i = 0; i < ids.length; i++)
      ids[i] = (bytes[i * 4] as number) + ((bytes[i * 4 + 1] as number) << 8);
    return { ids, w, h, of };
  }

  private findPin(id: string) {
    const t0 = performance.now();
    this.pinDirty = false;
    this.stats.pinSearches++;
    const meshes = this.muscleMeshes.get(id);
    const { ids, w, h, of } = this.drawIds();
    const mine = new Set<number>();
    of.forEach((mesh, k) => {
      if (mesh && meshes?.includes(mesh)) mine.add(k);
    });
    const at = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < w && y < h && mine.has(ids[y * w + x] as number);
    for (const margin of [4, 2, 1, 0]) {
      const seen: { x: number; y: number }[] = [];
      let sx = 0;
      let sy = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!at(x, y)) continue;
          if (
            margin > 0 &&
            !(
              at(x - margin, y) &&
              at(x + margin, y) &&
              at(x, y - margin) &&
              at(x, y + margin)
            )
          )
            continue;
          seen.push({ x, y });
          sx += x;
          sy += y;
        }
      if (seen.length === 0) continue;
      const mx = sx / seen.length;
      const my = sy / seen.length;
      let pick = seen[0] as { x: number; y: number };
      let best = Number.POSITIVE_INFINITY;
      for (const p of seen) {
        const d = (p.x - mx) ** 2 + (p.y - my) ** 2;
        if (d < best) {
          best = d;
          pick = p;
        }
      }
      // One ray turns the pixel into a point of the model.
      this.stats.pinRays++;
      this.raycaster.setFromCamera(
        new Vector2(((pick.x + 0.5) / w) * 2 - 1, ((pick.y + 0.5) / h) * 2 - 1),
        this.camera,
      );
      const hit = this.raycaster.intersectObjects(meshes ?? [], false)[0];
      if (hit) {
        this.pinPoint = hit.point.clone();
        this.pinBehind = false;
        this.stats.pinMs = performance.now() - t0;
        return;
      }
    }
    this.pinPoint = this.boxOf({ kind: "muscle", id }).getCenter(new Vector3());
    this.pinBehind = true;
    this.stats.pinMs = performance.now() - t0;
  }

  /** Counters for the tests: how many searches and rays each job has made. */
  readonly stats = {
    pinSearches: 0,
    pinRays: 0,
    fadeRays: 0,
    fadeWork: 0,
    pinMs: 0,
  };
  private pinId: string | null = null;
  private pinPoint: Vector3 | null = null;
  private pinBehind = false;
  private pinDirty = false;
  private pinChanged = 0;
  private pinSig = "";
  private pinTimer: ReturnType<typeof setTimeout> | null = null;
  private fadeSet = new Set<Mesh>();
  private fadeTodo = new Set<Mesh>();
  private contextCache: Mesh[] | null = null;
  private contextMeshes(): Mesh[] {
    this.contextCache ??= this.allMeshes.filter(
      (m) => m.userData.layer === "context",
    );
    return this.contextCache;
  }
  private fadeSig = "";
  private fadeFor: string | null = null;
  private fadeAt = 0;
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;

  /** Ribs and spine that stand between the camera and the chosen muscle fade out, the others stay. */
  private fade(dt: number): boolean {
    const id = this.selected;
    const shown = id !== null && this.isVisible(id);
    const points = shown ? this.pointsOf(id as string) : null;
    const sig = `${id}${this.signature()}${this.ghostFor}${this.visRev}`;
    const due = performance.now() - this.fadeAt >= 250;
    const stale = sig !== this.fadeSig || id !== this.fadeFor;
    if (stale && !due && this.fadeTimer === null) {
      this.fadeTimer = setTimeout(() => {
        this.fadeTimer = null;
        this.opts.invalidate();
      }, 260);
    }
    const compute = !!points && stale && due;
    const blocking = compute ? new Set<Mesh>() : this.fadeSet;
    if (!points && blocking.size > 0) {
      blocking.clear();
      this.fadeTodo = new Set(this.contextMeshes());
    }
    if (compute) {
      this.fadeSig = sig;
      this.fadeFor = id;
      this.fadeAt = performance.now();
      const centre = this.boxOf({ kind: "muscle", id: id as string }).getCenter(
        new Vector3(),
      );
      const samples: Vector3[] = [centre];
      const n = points.length / 6;
      for (let k = 0; k < 8; k++) {
        const i = Math.floor((k * n) / 8) * 6;
        samples.push(
          new Vector3(
            points[i] as number,
            points[i + 1] as number,
            points[i + 2] as number,
          ),
        );
      }
      const context = this.contextMeshes();
      this.fadeTodo = new Set(context);
      for (const target of samples) {
        const dir = target.clone().sub(this.camera.position);
        const far = dir.length();
        this.raycaster.set(this.camera.position, dir.normalize());
        this.stats.fadeRays++;
        for (const hit of this.raycaster.intersectObjects(context, false))
          if (hit.distance < far - 0.003) blocking.add(hit.object as Mesh);
      }
    }
    if (compute) this.fadeSet = blocking;
    let more = false;
    // Only the meshes that still move are visited; with nothing to fade this loop has nothing to do.
    for (const mesh of this.fadeTodo) {
      this.stats.fadeWork++;
      const material = mesh.material as MeshStandardMaterial;
      const goal = blocking.has(mesh) ? 0.1 : 1;
      const next = damp(material.opacity, goal, 14, dt);
      // With less motion asked for, the fade is at its end at once.
      const value =
        this.opts.reducedMotion() || Math.abs(next - goal) < 0.01 ? goal : next;
      if (value !== material.opacity) {
        // A rib that becomes faint (or solid) changes what covers the muscle: the pin is looked for again.
        if (material.opacity < 0.5 !== value < 0.5) this.touchPin();
        material.opacity = value;
        more = more || value !== goal;
      }
      if (value === goal) this.fadeTodo.delete(mesh);
    }
    return more;
  }

  private freeEnvironment() {
    const target = this.environment?.userData.target as
      | { dispose(): void }
      | undefined;
    target?.dispose();
    this.environment?.dispose();
  }

  /** True after the attempt failed or the stage was discarded: nothing more is reported or built. */
  over = false;

  /** The first failure ends the attempt. */
  fail() {
    this.over = true;
  }

  /** Frees everything this stage owns, once. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.over = true;
    if (this.pinTimer) clearTimeout(this.pinTimer);
    if (this.fadeTimer) clearTimeout(this.fadeTimer);
    this.pinTimer = null;
    this.fadeTimer = null;
    this.controls.dispose();
    this.opts.scene.remove(this.root, this.rig);
    this.root.traverse((node: Object3D) => {
      const mesh = node as Mesh;
      if (mesh.isMesh) mesh.geometry.dispose();
    });
    for (const mesh of this.allMeshes) {
      const m = mesh.material as Material;
      if (
        m !== this.mats.rest &&
        m !== this.mats.selected &&
        m !== this.mats.dim &&
        m !== this.boneMaterial
      )
        m.dispose();
    }
    for (const m of Object.values(this.mats)) m.dispose();
    this.boneMaterial.dispose();
    this.contextMaterial.dispose();
    this.ghostMuscle.dispose();
    this.ghostBone.dispose();
    this.outline.dispose();
    for (const m of this.idMaterials.values()) m.dispose();
    this.idMaterials.clear();
    this.idTarget?.dispose();
    this.rig.traverse((node: Object3D) => {
      (node as { shadow?: { dispose(): void } }).shadow?.dispose();
    });
    if (this.opts.scene.environment === this.environment)
      this.opts.scene.environment = null;
    this.freeEnvironment();
    this.environment = null;
  }
  private disposed = false;
}
