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
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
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
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Manifest } from "./data";
import { angleDelta, corners, damp, fitDistance } from "./framing";

export type ViewName = "front" | "back" | "left" | "right";
/** Left is +X and the front is +Z (docs/specs/6-arm-export.md, "Coordinates"). The camera stands on the named side. */
export const VIEW_AZIMUTH: Record<ViewName, number> = {
  front: 0,
  left: Math.PI / 2,
  back: Math.PI,
  right: -Math.PI / 2,
};
const START_POLAR = 1.5;

export type Subject = { kind: "region" } | { kind: "muscle"; id: string };

export interface StageOptions {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  /** Asks for one more frame. */
  invalidate: () => void;
  reducedMotion: () => boolean;
  /** The learner took the camera with the mouse, finger, wheel or keys. */
  onFree: () => void;
}

export interface Layout {
  /** How far the model's middle sits right of the middle of the stage, as a share of its width. */
  shiftX: number;
  /** And below it, in pixels (a header lies over the top of the stage). */
  shiftY: number;
  /** How much of the stage height a chosen muscle fills. */
  muscleFill: number;
  regionFill: number;
}

type Layer = "muscles" | "bones" | "context";
const LAYERS: Layer[] = ["muscles", "bones", "context"];

const COLOURS = {
  // Dark neutral stone, so that one living muscle is the only warm thing on the stage.
  muscle: ["#3f3935", "#6f665d"],
  selected: ["#d63a26", "#f4e6d0"],
  dim: ["#2b2623", "#3f3834"],
  bone: "#58514a",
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
      width: { value: 2.5 },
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
      void main() { gl_FragColor = vec4(0.96, 0.92, 0.85, 1.0); }`,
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
  const texture = generator.fromScene(room, 0.04).texture;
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
  layout: Layout = { shiftX: 0, shiftY: 0, muscleFill: 0.42, regionFill: 0.86 };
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
  loaded = false;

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

    // The light rig stands with the camera: whichever side the learner looks from, the key light is on its front.
    scene.add(this.root, this.rig, opts.camera);
    const sky = new HemisphereLight("#f4eee6", "#2b1f18", 0.55);
    const key = new DirectionalLight("#fff3e6", 2.6);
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
    const rim = new DirectionalLight("#ffa65c", 2.4);
    rim.position.set(1.3, 0.7, -1.6);
    const fill = new DirectionalLight("#e9eef5", 0.55);
    fill.position.set(0.9, 0.1, 1.3);
    this.rig.add(sky, key, rim, fill);

    this.environment = studioEnvironment(renderer);
    scene.environment = this.environment;
    scene.environmentIntensity = 1;

    this.camera.position.set(0, 1.06, 2.4);
    this.controls = new OrbitControls(this.camera, renderer.domElement);
    const c = this.controls;
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.enablePan = false;
    c.rotateSpeed = 0.7;
    c.zoomSpeed = 0.8;
    c.minDistance = 0.12;
    c.maxDistance = 4;
    c.minPolarAngle = 0.2;
    c.maxPolarAngle = Math.PI - 0.2;
    c.addEventListener("start", () => {
      this.goal = null;
      this.opts.onFree();
    });
    c.addEventListener("change", () => this.opts.invalidate());
    c.target.set(0.19, 1.06, 0);
    c.update();
  }

  /** The reflections live in video memory. A lost context empties them, so they are drawn again. */
  rebuildEnvironment() {
    this.environment?.dispose();
    this.environment = studioEnvironment(this.opts.renderer);
    this.opts.scene.environment = this.environment;
    this.opts.invalidate();
  }

  setSize(width: number, height: number) {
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
    this.outline.uniforms.viewport!.value.set(w * dpr, h * dpr);
    this.outline.uniforms.width!.value = 2.5 * dpr;
    if (this.loaded)
      this.frame(this.subject, { instant: true, keepAngles: true });
    this.opts.invalidate();
  }

  async load(
    manifest: Manifest,
    onProgress: (loaded: number, total: number) => void,
  ) {
    this.manifest = manifest;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const wanted = manifest.files
      .map((f, i) => ({ f, i }))
      .filter(({ f }) => (LAYERS as string[]).includes(f.layer));
    const total = wanted.reduce((sum, { f }) => sum + f.bytes, 0);
    const got = new Map<number, number>();
    const gltfs = await Promise.all(
      wanted.map(({ f, i }) =>
        loader.loadAsync(`/models/${f.path}`, (e) => {
          got.set(i, Math.min(e.loaded, f.bytes));
          let sum = 0;
          for (const v of got.values()) sum += v;
          onProgress(sum, total);
        }),
      ),
    );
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
              : this.contextMaterial;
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
    this.loaded = true;
    this.applyState();
    this.frame(this.subject, { instant: true });
    // Shaders are built before the learner sees the first picture.
    await this.opts.renderer.compileAsync(this.opts.scene, this.camera);
    this.opts.invalidate();
  }

  private boneMaterial = new MeshStandardMaterial({
    color: COLOURS.bone,
    roughness: 0.6,
    metalness: 0,
    envMapIntensity: 0.4,
  });
  private contextMaterial = new MeshStandardMaterial({
    color: COLOURS.context,
    roughness: 0.75,
    metalness: 0,
    envMapIntensity: 0.2,
  });

  // ---- what is shown ----

  setState(selected: string | null, hidden: Set<string>, isolate: boolean) {
    this.selected = selected;
    this.hidden = hidden;
    this.isolate = isolate;
    this.applyState();
    this.opts.invalidate();
  }

  isVisible(id: string): boolean {
    return !(
      this.hidden.has(id) ||
      (this.isolate && this.selected !== null && id !== this.selected)
    );
  }

  visibleMuscles(): string[] {
    return [...this.muscleMeshes.keys()].filter((id) => this.isVisible(id));
  }

  private applyState() {
    for (const [id, meshes] of this.muscleMeshes) {
      const visible = this.isVisible(id);
      const chosen = this.selected === id;
      const spotlight = this.selected !== null && this.isVisible(this.selected);
      for (const mesh of meshes) {
        mesh.visible = visible;
        mesh.material = !spotlight
          ? this.mats.rest
          : chosen
            ? this.mats.selected
            : this.mats.dim;
        const line = this.outlineOf(mesh);
        line.visible = chosen && visible;
      }
    }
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
    const radius = fitDistance(
      points,
      target,
      direction,
      new Vector3(0, 1, 0),
      this.camera.fov,
      this.camera.aspect,
      fill,
    );
    this.goal = { target, radius, theta, phi };
    if (opts.instant || this.opts.reducedMotion()) {
      this.step(1, true);
      this.goal = null;
    }
    this.opts.invalidate();
  }

  /** Looks from a side at the same subject. */
  look(view: ViewName, instant = false) {
    this.frame(this.subject, { view, instant });
  }

  get busy(): boolean {
    return this.goal !== null;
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
    }
  }

  /** One rendered frame's work. Returns true while something still moves, so that the next frame is asked for. */
  tick(dt: number): boolean {
    this.step(dt);
    const moved = this.controls.update();
    // The light rig stays with the view.
    this.rig.position.copy(this.controls.target);
    this.rig.quaternion.copy(this.camera.quaternion);
    const spherical = new Spherical().setFromVector3(
      this.camera.position.clone().sub(this.controls.target),
    );
    this.opts.scene.environmentRotation.y = spherical.theta;
    return moved || this.goal !== null;
  }

  // ---- picking and labels ----

  /** The first thing under a point of the stage, as the learner sees it. Hidden meshes do not count. */
  pick(
    clientX: number,
    clientY: number,
  ): { layer: Layer; muscleId: string | null } | null {
    const rect = this.opts.renderer.domElement.getBoundingClientRect();
    const ndc = new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1),
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const live = this.allMeshes.filter((m) => m.visible);
    const hit = this.raycaster.intersectObjects(live, false)[0];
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

  /** A point on the chosen muscle that faces the camera, near the middle of the muscle, on the stage in pixels. */
  anchor(id: string): { x: number; y: number } | null {
    if (!this.isVisible(id)) return null;
    const points = this.pointsOf(id);
    if (!points) return null;
    const centre = this.boxOf({ kind: "muscle", id }).getCenter(new Vector3());
    const toCamera = new Vector3();
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < points.length; i += 6) {
      toCamera
        .set(
          this.camera.position.x - (points[i] as number),
          this.camera.position.y - (points[i + 1] as number),
          this.camera.position.z - (points[i + 2] as number),
        )
        .normalize();
      const facing =
        toCamera.x * (points[i + 3] as number) +
        toCamera.y * (points[i + 4] as number) +
        toCamera.z * (points[i + 5] as number);
      if (facing < 0.35) continue;
      const dx = (points[i] as number) - centre.x;
      const dy = (points[i + 1] as number) - centre.y;
      const dz = (points[i + 2] as number) - centre.z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    const p =
      best >= 0
        ? new Vector3(
            points[best] as number,
            points[best + 1] as number,
            points[best + 2] as number,
          )
        : centre;
    const ndc = p.clone().project(this.camera);
    return {
      x: ((ndc.x + 1) / 2) * this.width,
      y: ((1 - ndc.y) / 2) * this.height,
    };
  }

  dispose() {
    this.controls.dispose();
    this.environment?.dispose();
  }
}
