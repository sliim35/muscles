import { navigate } from "astro:transitions/client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Component,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { AtlasMessages } from "../../locales";
import { insideMask, isClick } from "./pick";
import { placeCard } from "./place";
import {
  type Action,
  initial as initialUi,
  reduce as reduceUi,
  type Say,
  type UiState,
} from "./state";
import "./atlas.css";
import {
  fill,
  type Lang,
  type Manifest,
  type MuscleEntry,
  searchMuscles,
  shortLatin,
  stepMuscle,
} from "./data";
import { type Layout, Stage, type ViewName } from "./stage";

export interface ViewerText {
  label: string;
  noWebgl: string;
  lost: string;
}

export interface Links {
  home: string;
  about: string;
  ru: string;
  en: string;
  credits: string;
  report: string;
}

export interface ViewerProps {
  page: "atlas" | "about" | "credits";
  lang: Lang;
  text: ViewerText;
  atlas: AtlasMessages;
  muscles: MuscleEntry[];
  links: Links;
}

type Status = "checking" | "ready" | "none";
const VIEWS: ViewName[] = ["front", "back", "left", "right"];
const VIEW_KEYS = ["Digit1", "Digit2", "Digit3", "Digit4"];

function hasWebgl(): boolean {
  const probe = document.createElement("canvas");
  // three.js 0.187 needs WebGL 2.
  return Boolean(probe.getContext("webgl2"));
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface SceneProps {
  stageRef: RefObject<Stage | null>;
  layout: Layout;
  onLost: (lost: boolean) => void;
  onFree: () => void;
  onProgress: (loaded: number, total: number) => void;
  onLoaded: () => void;
  onFailed: () => void;
  onPick: (muscleId: string | null, layer: string | null) => void;
  onFrame: (stage: Stage) => void;
  attempt: number;
}

/** Builds the stage once, draws frames only while something moves, and offers `window.__viewer` to the tests. */
function Scene(props: SceneProps) {
  const frameMs = useRef<number[]>([]);
  const { gl, camera, scene, invalidate, size } = useThree();
  const stage = useRef<Stage | null>(null);
  const latest = useRef(props);
  latest.current = props;

  // biome-ignore lint/correctness/useExhaustiveDependencies: The scene is built once per context; size, layout and attempt are applied through their own effects.
  useEffect(() => {
    const canvas = gl.domElement;
    const s = new Stage({
      renderer: gl,
      scene,
      camera: camera as never,
      invalidate,
      reducedMotion: reduced,
      onFree: () => latest.current.onFree(),
    });
    stage.current = s;
    props.stageRef.current = s;
    s.layout = props.layout;
    s.setSize(size.width, size.height);
    s.controls.enableDamping = !reduced();

    let alive = true;
    (async () => {
      try {
        const response = await fetch("/models/manifest.json", {
          cache: "no-cache",
        });
        if (!response.ok)
          throw new Error(`the manifest answered ${response.status}`);
        const manifest = (await response.json()) as Manifest;
        await s.load(manifest, (a, b) => latest.current.onProgress(a, b));
        if (alive) latest.current.onLoaded();
      } catch {
        s.fail();
        if (alive) latest.current.onFailed();
      }
    })();

    const lose = () => {
      s.lost = true;
      latest.current.onLost(true);
    };
    const restore = () => {
      s.rebuildEnvironment();
      s.lost = false;
      latest.current.onLost(false);
      invalidate();
    };
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);

    // A tap or a click is a press and a release that stay put. A drag is the camera's.
    let down: {
      button: number;
      x: number;
      y: number;
      t: number;
      id: number;
      far: number;
    } | null = null;
    let fingers = 0;
    const onDown = (e: PointerEvent) => {
      fingers++;
      down =
        fingers === 1
          ? {
              button: e.button,
              far: 0,
              x: e.clientX,
              y: e.clientY,
              t: performance.now(),
              id: e.pointerId,
            }
          : null;
    };
    const onMove = (e: PointerEvent) => {
      // The largest distance from the press counts, even if the pointer comes back.
      if (down && down.id === e.pointerId)
        down.far = Math.max(
          down.far,
          Math.hypot(e.clientX - down.x, e.clientY - down.y),
        );
    };
    const onUp = (e: PointerEvent) => {
      fingers = Math.max(0, fingers - 1);
      if (!down || down.id !== e.pointerId) return;
      const moved = Math.max(
        down.far,
        Math.hypot(e.clientX - down.x, e.clientY - down.y),
      );
      const press = {
        button: down.button,
        far: moved,
        ms: performance.now() - down.t,
      };
      down = null;
      if (!isClick(press)) return;
      // The model fades out under the edges of its mask: what is not drawn there is not picked either.
      const box = canvas.getBoundingClientRect();
      const css = getComputedStyle(canvas.closest(".stage") ?? canvas);
      const left = Number.parseFloat(css.getPropertyValue("--fl"));
      const right = Number.parseFloat(css.getPropertyValue("--fr"));
      if (!insideMask(e.clientX - box.left, left, right)) return;
      const hit = s.pick(e.clientX, e.clientY);
      latest.current.onPick(hit?.muscleId ?? null, hit?.layer ?? null);
    };
    const onCancel = () => {
      fingers = 0;
      down = null;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);

    let frames = 0;
    // Fetched now: while the context is lost, getExtension returns null.
    const ext = gl.getContext().getExtension("WEBGL_lose_context");
    const original = gl.render;
    gl.render = (a, b) => {
      frames++;
      // A frame to the canvas (not the id picture) after the state was applied: the model is on the screen.
      original.call(gl, a, b);
      if (s.applied && gl.getRenderTarget() === null) s.presented = true;
    };
    const api = {
      camera: () => ({
        id: camera.uuid,
        position: camera.position.toArray(),
        target: s.controls.target.toArray(),
        fov: (camera as { fov: number }).fov,
        view: camera.matrixWorldInverse.toArray(),
        projection: camera.projectionMatrix.toArray(),
        width: size.width,
        height: size.height,
      }),
      frames: () => frames,
      loaded: () => s.ready && s.applied && s.presented,
      moving: () => s.busy,
      visibleMuscles: () => s.visibleMuscles(),
      drawnMuscles: () => s.drawnMuscles(),
      inventory: () => s.inventory(),
      ghosts: () => s.ghosts(),
      viewScores: (id: string) => s.viewScores(id),
      stats: () => ({ ...s.stats }),
      frameMs: () => [...frameMs.current],
      loseContext: () => ext?.loseContext(),
      restoreContext: () => ext?.restoreContext(),
    };
    (window as unknown as { __viewer: typeof api }).__viewer = api;
    return () => {
      alive = false;
      gl.render = original;
      s.dispose();
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      delete (window as unknown as { __viewer?: unknown }).__viewer;
      props.stageRef.current = null;
      stage.current = null;
    };
    // The stage is built once per renderer; a retry builds it again.
  }, [gl, camera, scene, invalidate, props.attempt]);

  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    s.layout = props.layout;
    s.setSize(size.width, size.height);
  }, [size.width, size.height, props.layout]);

  useFrame((_, dt) => {
    const s = stage.current;
    if (!s) return;
    const t0 = performance.now();
    const more = s.tick(Math.min(dt, 0.1));
    latest.current.onFrame(s);
    frameMs.current.push(performance.now() - t0);
    if (frameMs.current.length > 300) frameMs.current.shift();
    if (more) invalidate();
  });
  return null;
}

/** Shows the fallback when the renderer cannot be created. */
class Guard extends Component<
  { fallback: ReactNode; children: ReactNode; onFail?: () => void },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onFail?.();
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * The free part of the stage on a desktop, in pixels from the left: it begins where the text column ends and ends
 * 20 px before the view controls, so that no tissue lies under words or controls. Same numbers as in the CSS.
 */
function freeArea(width: number): { left: number; right: number } {
  const pad = Math.min(112, Math.max(20, 0.053 * width));
  const padRight = Math.min(56, Math.max(20, 0.028 * width));
  const left = pad + Math.min(0.4 * width, 620);
  const right = Math.max(left + 240, width - padRight - 190 - 20);
  return { left, right };
}

function useDesktop(): boolean {
  const [desktop, setDesktop] = useState(true);
  useEffect(() => {
    const q = matchMedia("(min-width: 960px)");
    const set = () => setDesktop(q.matches);
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);
  return desktop;
}

export default function Viewer(props: ViewerProps) {
  const { page, lang, text, atlas: t, muscles, links } = props;
  const other: Lang = lang === "ru" ? "en" : "ru";
  const desktop = useDesktop();
  const [status, setStatus] = useState<Status>("checking");
  const [lost, setLost] = useState(false);
  const [load, setLoad] = useState<
    | { state: "loading"; loaded: number; total: number }
    | { state: "ready" }
    | { state: "error" }
  >({ state: "loading", loaded: 0, total: 0 });
  const [attempt, setAttempt] = useState(0);
  // What the learner chose lives in one state, changed only by the pure function in state.ts.
  const [ui, setUi] = useState<UiState>(initialUi);
  const uiRef = useRef(ui);
  const current = ui.current;
  const isolate = ui.isolate;
  const view = ui.view;
  const hidden = useMemo(
    () => new Set(ui.hidden) as ReadonlySet<string>,
    [ui.hidden],
  );
  const [announce, setAnnounce] = useState({ text: "", n: 0 });
  const stageRef = useRef<Stage | null>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const stageEl = useRef<HTMLElement>(null);
  const viewsEl = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => setStatus(hasWebgl() ? "ready" : "none"), []);

  const byId = useMemo(() => new Map(muscles.map((m) => [m.id, m])), [muscles]);
  const entry = current ? byId.get(current) : undefined;
  const shaped = entry && entry.state === "from-model" ? entry.id : null;
  const nameOf = (m: MuscleEntry) => m.names[lang];
  const withShape = muscles.filter((m) => m.state === "from-model").length;
  const viewName = (v: ViewName) =>
    ({
      front: t.viewFront,
      back: t.viewBack,
      left: t.viewLeft,
      right: t.viewRight,
    })[v];

  // The text column stands on the left; the model stands in the free part of the stage, to its right.
  const [width, setWidth] = useState(1440);
  useEffect(() => {
    const set = () => setWidth(window.innerWidth);
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);
  const free = useMemo(() => freeArea(width), [width]);
  const layout: Layout = useMemo(() => {
    if (!desktop)
      return {
        shiftX: 0,
        shiftY: 0,
        muscleFill: 0.5,
        regionFill: 0.9,
        freeWidth: 1,
      };
    const { left, right } = freeArea(width);
    const centre = (left + right) / 2;
    return {
      shiftX: centre / width - 0.5,
      shiftY: 39,
      muscleFill: 0.44,
      regionFill: 0.82,
      // The core of the model stands inside the middle part; the soft edges of the mask take the rest.
      freeWidth: (right - left) / width,
    };
  }, [desktop, width]);

  // ---- what the stage shows follows these three ----
  // biome-ignore lint/correctness/useExhaustiveDependencies: The stage state follows what the learner chose; the load state is read only to wait for the model.
  useEffect(() => {
    stageRef.current?.setState(shaped, hidden as Set<string>, isolate);
  }, [shaped, hidden, isolate, load.state]);

  // An announcement in the old language is not kept when the language changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on a change of language only
  useEffect(() => setAnnounce({ text: "", n: 0 }), [lang]);

  const say = useCallback(
    (s: string) => setAnnounce((a) => ({ text: s, n: a.n + 1 })),
    [],
  );

  const byIdRef = useRef(byId);
  byIdRef.current = byId;
  const sayText = useCallback(
    (say: Say) => {
      if (!say) return "";
      const name = (id: string) => byIdRef.current.get(id)?.names[lang] ?? "";
      switch (say.key) {
        case "selected":
          return fill(t.announceSelected, { name: name(say.id) });
        case "noShape":
          return fill(t.announceNoShape, { name: name(say.id) });
        case "hidden":
          return fill(t.announceHidden, { name: name(say.id) });
        case "shown":
          return fill(t.announceShown, { name: name(say.id) });
        case "isolated":
          return t.announceIsolated;
        case "region":
          return t.announceRegion;
        case "all":
          return t.announceAll;
        case "someHidden":
          return fill(t.hiddenNote, { n: say.n });
        case "view":
          return fill(t.announceView, {
            view: {
              front: t.viewFront,
              back: t.viewBack,
              left: t.viewLeft,
              right: t.viewRight,
            }[say.view].toLowerCase(),
          });
      }
    },
    [t, lang],
  );
  /** Every button and every key goes through here. */
  const act = useCallback(
    (action: Action, quiet = false) => {
      const r = reduceUi(
        uiRef.current,
        action,
        (id) => byIdRef.current.get(id)?.state === "from-model",
      );
      uiRef.current = r.state;
      setUi(r.state);
      if (!quiet && r.say) say(sayText(r.say));
      return r.state;
    },
    [say, sayText],
  );

  /** A side asked for before the model was there: it wins over the side that shows a muscle best. */
  const askedEarly = useRef(false);
  /**
   * The model is compiled and in the scene: what the learner chose while it was loading is applied now, with the
   * state, before the first picture (the screen is "ready" only then).
   */
  const onModelReady = useCallback(() => {
    const stage = stageRef.current;
    setLoad((l) => (l.state === "error" ? l : { state: "ready" }));
    if (!stage) return;
    const u = uiRef.current;
    const m = u.current ? byIdRef.current.get(u.current) : undefined;
    const shapedNow = m?.state === "from-model" ? m.id : null;
    stage.setState(shapedNow, new Set(u.hidden), u.isolate);
    if (shapedNow) {
      const looked = stage.focusMuscle(shapedNow, u.view, askedEarly.current);
      if (looked && looked !== u.view)
        act({ type: "seen", view: looked }, true);
    } else if (u.view && u.view !== "front") stage.look(u.view, true);
    askedEarly.current = false;
    stage.applied = true;
    stage.redraw();
  }, [act]);

  const select = useCallback(
    (id: string | null, opts: { announce?: boolean } = {}) => {
      const m = id ? byId.get(id) : undefined;
      if (!m) {
        const next = act({ type: "region" }, opts.announce === false);
        stageRef.current?.frame(
          { kind: "region" },
          next.view ? { view: next.view } : { keepAngles: true },
        );
        return;
      }
      const next = act({ type: "select", id: m.id }, opts.announce === false);
      const stage = stageRef.current;
      if (m.state === "from-model") {
        const looked = stage?.focusMuscle(m.id, next.view);
        if (looked && looked !== next.view)
          act({ type: "seen", view: looked }, true);
      } else
        stage?.frame(
          { kind: "region" },
          next.view ? { view: next.view } : { keepAngles: true },
        );
    },
    [byId, act],
  );

  const toRegion = useCallback(() => select(null), [select]);

  const goView = useCallback(
    (v: ViewName) => {
      act({ type: "view", view: v });
      if (!stageRef.current?.ready) askedEarly.current = true;
      stageRef.current?.look(v);
    },
    [act],
  );

  const reset = useCallback(() => goView("front"), [goView]);

  const step = useCallback(
    (d: 1 | -1) => {
      const m = stepMuscle(muscles, current, d);
      if (m) select(m.id);
    },
    [muscles, current, select],
  );

  const toggleHide = useCallback(
    () => act({ type: "hide", shaped }),
    [act, shaped],
  );
  const toggleIsolate = useCallback(
    () => act({ type: "isolate", shaped }),
    [act, shaped],
  );
  const showAll = useCallback(() => act({ type: "showAll" }), [act]);
  const zoom = useCallback(
    (factor: number) => stageRef.current?.zoom(factor),
    [],
  );

  // ---- the keyboard ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      const typing = el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if (e.code === "Slash" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      // The search is on every page, the other keys belong to the Atlas.
      if (typing || page !== "atlas") return;
      const v = VIEW_KEYS.indexOf(e.code);
      if (v >= 0) goView(VIEWS[v] as ViewName);
      else if (e.code === "KeyR") reset();
      else if (e.code === "Escape") toRegion();
      else if (e.code === "KeyN") step(1);
      else if (e.code === "KeyP") step(-1);
      else if (e.code === "Equal" || e.code === "NumpadAdd") zoom(0.8);
      else if (e.code === "Minus" || e.code === "NumpadSubtract") zoom(1.25);
      else if (e.code === "KeyH") toggleHide();
      else if (e.code === "KeyI" && shaped) toggleIsolate();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [
    page,
    goView,
    reset,
    toRegion,
    step,
    toggleHide,
    toggleIsolate,
    shaped,
    zoom,
  ]);

  // ---- the label beside the muscle ----
  const onFrame = useCallback(
    (stage: Stage) => {
      const pin = pinRef.current;
      if (!pin) return;
      const spot = shaped ? stage.anchor(shaped) : null;
      if (!spot) {
        pin.dataset.on = "0";
        return;
      }
      const box = stageEl.current?.getBoundingClientRect();
      const keep = viewsEl.current?.getBoundingClientRect();
      const label = pin.querySelector<HTMLElement>(".pin-label");
      let side: "right" | "left" = "right";
      let lift = 0;
      let shift = 0;
      let joint = -1;
      if (box && label && desktop) {
        // One safe area of 12 px on every side, also when the learner has zoomed or turned the model; the line gives way.
        const placed = placeCard({
          x: box.left + spot.x,
          y: box.top + spot.y,
          w: label.offsetWidth,
          h: label.offsetHeight,
          stage: box,
          column:
            document.querySelector("main")?.getBoundingClientRect().right ??
            box.left,
          views: keep ? { left: keep.left, top: keep.top } : null,
          header:
            document.querySelector(".top")?.getBoundingClientRect().bottom ?? 0,
          longest: Math.min(150, Math.max(40, box.width * 0.09)),
        });
        side = placed.side;
        lift = placed.lift;
        shift = placed.shift;
        joint =
          placed.line > 0
            ? -1
            : side === "right"
              ? -(5.5 + shift)
              : -5.5 + shift;
        pin.style.setProperty("--line", `${placed.line}px`);
      } else {
        pin.style.removeProperty("--line");
        if (box && box.right - 12 - (box.left + spot.x) < pin.offsetWidth + 12)
          side = "left";
      }
      pin.style.setProperty("--lift", `${lift}px`);
      pin.style.setProperty("--shift", `${shift}px`);
      pin.style.setProperty("--joint", `${joint}px`);
      pin.style.setProperty("--up", `${Math.max(0, -lift)}px`);
      pin.style.setProperty("--down", `${Math.max(0, lift)}px`);
      pin.dataset.behind = spot.behind ? "1" : "0";
      pin.dataset.side = side;
      pin.dataset.on = "1";
      pin.style.transform = `translate(${side === "left" ? spot.x - pin.offsetWidth + 5.5 : spot.x}px, ${spot.y}px)`;
    },
    [shaped, desktop],
  );
  // A muscle without a shape has no pin: the frame loop does not run for it, so the pin is cleared here.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the chosen muscle changes
  useEffect(() => {
    if (!shaped && pinRef.current) pinRef.current.dataset.on = "0";
  }, [shaped]);
  // The title never breaks a word: its size follows the longest word of the name, down to what the column holds.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the name, the language or the width changes
  useLayoutEffect(() => {
    const h1 = document.getElementById("atlas-h1");
    if (!h1) return;
    const fit = () => {
      h1.style.fontSize = "";
      const style = getComputedStyle(h1);
      const size = Number.parseFloat(style.fontSize);
      const column = h1.clientWidth;
      if (column === 0) return;
      // Measured in the page with the face that is really used, not in a canvas.
      const probe = document.createElement("span");
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-family:${style.fontFamily};font-size:${style.fontSize};font-weight:${style.fontWeight};font-style:${style.fontStyle};letter-spacing:${style.letterSpacing};font-variation-settings:${style.fontVariationSettings}`;
      document.body.append(probe);
      let widest = 0;
      for (const word of (h1.textContent ?? "").split(/\s+|(?<=-)/)) {
        probe.textContent = word;
        widest = Math.max(widest, probe.getBoundingClientRect().width);
      }
      probe.remove();
      if (widest > column * 0.98)
        h1.style.fontSize = `${Math.floor(((size * column * 0.98) / widest) * 10) / 10}px`;
      // What the page really shows decides: a line that is still wider than the column makes the size smaller.
      for (let k = 0; k < 4 && h1.scrollWidth > h1.clientWidth + 0.5; k++) {
        const now = Number.parseFloat(getComputedStyle(h1).fontSize);
        h1.style.fontSize = `${Math.floor(((now * h1.clientWidth * 0.98) / h1.scrollWidth) * 10) / 10}px`;
      }
    };
    fit();
    // For two seconds after a new title, a line that has become wider than the column (a face arriving late) is
    // made smaller; this never makes the title larger.
    const watch = setInterval(() => {
      for (let k = 0; k < 4 && h1.scrollWidth > h1.clientWidth + 0.5; k++) {
        const now = Number.parseFloat(getComputedStyle(h1).fontSize);
        h1.style.fontSize = `${Math.floor(((now * h1.clientWidth * 0.98) / h1.scrollWidth) * 10) / 10}px`;
      }
    }, 100);
    const stop = setTimeout(() => clearInterval(watch), 2000);
    // The size is measured again when the face of the title has arrived: before that the browser measures a
    // fallback face.
    const text = h1.textContent ?? "";
    document.fonts?.load("300 50px Onest", text).then(fit, () => {});
    document.fonts?.addEventListener("loadingdone", fit);
    return () => {
      clearInterval(watch);
      clearTimeout(stop);
      document.fonts?.removeEventListener("loadingdone", fit);
    };
  }, [current, lang, width, desktop, page]);

  // ---- search ----
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(
    () => searchMuscles(muscles, query),
    [muscles, query],
  );
  const focusHeading = useRef(false);
  const [choice, setChoice] = useState(0);
  /** A choice from the search or from the model itself: on the other pages it opens the Atlas with the muscle. */
  const chooseId = (id: string) => {
    setOpen(false);
    setQuery("");
    setActive(0);
    // The name is announced by the live region, and the keyboard goes on from the name.
    if (page !== "atlas") {
      // The muscle is shown in the Atlas, in the same language.
      pendingChoice.current = id;
      navigate(links.home);
      return;
    }
    focusHeading.current = true;
    setChoice((c) => c + 1);
    select(id);
  };
  const choose = (m: MuscleEntry) => chooseId(m.id);
  const onPick = (id: string | null) => {
    if (!id) return;
    if (page === "atlas") select(id);
    else chooseId(id);
  };
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelBlur = () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = null;
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only on leaving
  useEffect(() => cancelBlur, []);
  const pendingChoice = useRef<string | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the page changes to the Atlas
  useEffect(() => {
    const id = pendingChoice.current;
    if (page !== "atlas" || !id) return;
    pendingChoice.current = null;
    focusHeading.current = true;
    setChoice((c) => c + 1);
    select(id);
  }, [page]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: The heading takes focus when a muscle is chosen, not when the list of muscles changes.
  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    document.getElementById("atlas-h1")?.focus();
  }, [choice]);
  const onSearchKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const m = results[active];
      if (open && m) choose(m);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      if (open) setOpen(false);
      else (e.target as HTMLInputElement).blur();
    }
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: the active row is scrolled into view when the list opens or changes too
  useEffect(() => {
    if (!open) return;
    const el = document.getElementById(`opt-${active}`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open, results]);

  const viewLabel = view ? viewName(view).toLowerCase() : "";
  const stageStatus =
    entry && shaped
      ? fill(t.stageStatusSelected, {
          view: viewLabel || "—",
          name: nameOf(entry),
        })
      : fill(t.stageStatus, { view: viewLabel || "—" });
  const stageNote =
    status !== "ready" ? null : load.state === "loading" ? (
      <>
        <span className="oi oi-progress" aria-hidden="true">
          <i />
          <i
            style={{
              ["--p" as string]: load.total ? load.loaded / load.total : 0.05,
            }}
          />
          <i />
        </span>
        <b>{t.loadingTitle}</b>
        <span>
          {fill(t.loadingText, {
            loaded: (load.loaded / 1e6).toFixed(1),
            total: (load.total / 1e6 || 0.96).toFixed(1),
          })}
        </span>
      </>
    ) : load.state === "error" ? (
      <>
        <b>{t.errorTitle}</b>
        <span>{t.errorText}</span>
        <br />
        <button
          type="button"
          className="btn btn-line"
          onClick={() => {
            setLoad({ state: "loading", loaded: 0, total: 0 });
            setAttempt((a) => a + 1);
          }}
        >
          {t.retry}
        </button>
      </>
    ) : null;

  const len = entry ? nameOf(entry).length : 0;
  const lenClass = len > 36 ? "l" : len > 24 ? "m" : "s";
  const dirty = hidden.size > 0 || isolate;
  const latin = entry?.names.la ?? "";

  return (
    <div
      className="atlas"
      data-m={entry ? "explore" : "region"}
      lang={undefined}
    >
      <a className="skip" href="#main">
        {t.skip}
      </a>
      <header className="top">
        <a className="brand" href={links.home} aria-label={t.brand}>
          <svg
            className="mark"
            viewBox="0 0 61 30"
            aria-hidden="true"
            focusable="false"
          >
            <path
              className="mark-m"
              d="M0 0.5h7.6V29.5h-7.6ZM21 14.3h7.6V29.5h-7.6ZM42 14.3h7.6V29.5h-7.6ZM0 14.3A14.3 14.3 0 0 1 28.6 14.3h-7.6A6.7 7.2 0 0 0 7.6 14.3ZM21 14.3A14.3 14.3 0 0 1 49.6 14.3h-7.6A6.7 7.2 0 0 0 28.6 14.3Z"
            />
            <path
              className="mark-dot"
              d="M52.6 25.8a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0Z"
            />
          </svg>
          <span>{t.brand}</span>
        </a>
        <nav className="nav" aria-label={t.navLabel}>
          <a
            href={links.home}
            aria-current={page === "atlas" ? "page" : undefined}
          >
            {t.navAtlas}
          </a>
          <a
            href={links.about}
            aria-current={page === "about" ? "page" : undefined}
          >
            {t.navAbout}
          </a>
        </nav>
        <div className="tools">
          {/* biome-ignore lint/a11y/useSemanticElements: a form with the search role is listed as search */}
          <form
            className="search"
            role="search"
            autoComplete="off"
            onSubmit={(e) => e.preventDefault()}
          >
            <svg className="ico" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="9" cy="9" r="5.6" />
              <path d="m13.2 13.2 3.6 3.6" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              role="combobox"
              aria-expanded={open}
              aria-controls="muscle-list"
              aria-autocomplete="list"
              aria-activedescendant={
                open && results[active] ? `opt-${active}` : undefined
              }
              aria-label={t.searchLabel}
              placeholder={fill(t.searchPlaceholder, { n: muscles.length })}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
                setOpen(true);
              }}
              onFocus={() => {
                // Coming back to the field cancels the close that was waiting, and a reopened list starts at its top.
                cancelBlur();
                setActive(0);
                setOpen(true);
              }}
              onBlur={() => {
                cancelBlur();
                blurTimer.current = setTimeout(() => setOpen(false), 120);
              }}
              onKeyDown={onSearchKey}
            />
            {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a keycap hint, not focusable */}
            <kbd className="key" aria-hidden="true">
              /
            </kbd>
            <span className="count" role="status">
              {open ? fill(t.searchCount, { n: results.length }) : ""}
            </span>
            {open && (
              <ul
                className="results"
                id="muscle-list"
                // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the results are a listbox of the combobox pattern
                role="listbox"
                aria-label={t.searchListLabel}
              >
                {results.length === 0 && (
                  <li className="none" role="presentation">
                    {t.searchNone}
                  </li>
                )}
                {results.map((m, i) => (
                  // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox input handles the keys
                  // biome-ignore lint/a11y/useFocusableInteractive: options are reached with the arrow keys through aria-activedescendant, not with Tab
                  <li
                    key={m.id}
                    id={`opt-${i}`}
                    // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: an option of the combobox listbox
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(m)}
                  >
                    <span>{m.names[lang]}</span>
                    <em className="latin" lang="la">
                      {m.names.la}
                    </em>
                    <span className="other">
                      <span lang={other}>{m.names[other]}</span>
                      {m.state === "missing" && (
                        <span className="tag-none" lang={lang}>
                          {" "}
                          · {t.noShapeTag}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </form>
          {/* biome-ignore lint/a11y/useSemanticElements: two links, not form controls */}
          <div className="lang" role="group" aria-label={t.langLabel}>
            <a
              href={links.ru}
              lang="ru"
              hrefLang="ru"
              aria-current={lang === "ru" ? "page" : undefined}
            >
              <span aria-hidden="true">{t.langShort.ru}</span>
              <span className="sr">{t.langNames.ru}</span>
            </a>
            <span aria-hidden="true" />
            <a
              href={links.en}
              lang="en"
              hrefLang="en"
              aria-current={lang === "en" ? "page" : undefined}
            >
              <span aria-hidden="true">{t.langShort.en}</span>
              <span className="sr">{t.langNames.en}</span>
            </a>
          </div>
        </div>
      </header>

      <section
        className="stage"
        ref={stageEl}
        style={
          desktop
            ? ({
                "--fl": `${free.left}px`,
                "--fr": `${free.right}px`,
              } as CSSProperties)
            : undefined
        }
        aria-label={text.label}
        data-ready={load.state === "ready" ? "1" : "0"}
      >
        <div className="glow" aria-hidden="true" />
        {status === "ready" && (
          <Guard
            fallback={<p className="stage-note">{text.noWebgl}</p>}
            onFail={() => setStatus("none")}
          >
            <Canvas
              frameloop="demand"
              dpr={desktop ? [1, 2] : [1, 1.5]}
              camera={{
                position: [0.19, 1.1, 2.6],
                fov: 30,
                near: 0.05,
                far: 12,
              }}
              gl={{ antialias: true, alpha: true }}
              style={{ touchAction: "none" }}
            >
              <Scene
                stageRef={stageRef}
                layout={layout}
                attempt={attempt}
                onLost={setLost}
                onFree={() => act({ type: "freeTurn" }, true)}
                onProgress={(loaded, total) =>
                  setLoad({ state: "loading", loaded, total })
                }
                onLoaded={onModelReady}
                onFailed={() => setLoad({ state: "error" })}
                onPick={onPick}
                onFrame={onFrame}
              />
            </Canvas>
          </Guard>
        )}
        {status === "none" && <p className="stage-note">{text.noWebgl}</p>}
        <div className="pins" aria-hidden="true">
          <div className="pin" ref={pinRef} data-on="0" data-side="right">
            <i className="pin-dot" />
            <i className="pin-line" />
            <span className="pin-label">
              <b>{entry ? nameOf(entry) : ""}</b>
              <em className="latin">{shortLatin(latin)}</em>
            </span>
          </div>
        </div>
        {status === "ready" && (
          <p className="stage-note" role="status">
            {stageNote}
          </p>
        )}
        <p className="stage-lost" role="status">
          {lost ? text.lost : ""}
        </p>
        {/* Two regions that stay in the page and take turns, so that the same words said again are heard again. */}
        <p className="sr" role="status" aria-live="polite" data-announce>
          {announce.n % 2 === 1 ? announce.text : ""}
        </p>
        <p className="sr" role="status" aria-live="polite" data-announce>
          {announce.n % 2 === 0 ? announce.text : ""}
        </p>
        <p className="sr" role="status" aria-live="polite">
          {stageStatus}
        </p>
      </section>

      {page === "atlas" && (
        <aside className="views" ref={viewsEl} aria-label={t.viewLabel}>
          <div className="views-set" role="radiogroup" aria-label={t.viewLabel}>
            {VIEWS.map((v, i) => (
              // biome-ignore lint/a11y/useSemanticElements: the design's row holds more than a native radio can
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={view === v}
                tabIndex={view === v || (view === null && i === 0) ? 0 : -1}
                onClick={() => goView(v)}
                onKeyDown={(e) => {
                  const d =
                    e.key === "ArrowDown" || e.key === "ArrowRight"
                      ? 1
                      : e.key === "ArrowUp" || e.key === "ArrowLeft"
                        ? -1
                        : 0;
                  if (!d) return;
                  e.preventDefault();
                  const next = VIEWS[(i + d + 4) % 4] as ViewName;
                  goView(next);
                  (
                    e.currentTarget.parentElement?.children[(i + d + 4) % 4] as
                      | HTMLElement
                      | undefined
                  )?.focus();
                }}
              >
                <span>{viewName(v)}</span>
                <kbd>{i + 1}</kbd>
              </button>
            ))}
          </div>
          <div className="views-more">
            <button
              type="button"
              onClick={() => zoom(0.8)}
              aria-keyshortcuts="+"
            >
              <span>{t.zoomIn}</span>
              <kbd>+</kbd>
            </button>
            <button
              type="button"
              onClick={() => zoom(1.25)}
              aria-keyshortcuts="-"
            >
              <span>{t.zoomOut}</span>
              <kbd>-</kbd>
            </button>
            <button type="button" onClick={reset}>
              <span>{t.reset}</span>
              <kbd>R</kbd>
            </button>
            {dirty && (
              <button type="button" onClick={showAll}>
                <span>{t.showAll}</span>
              </button>
            )}
          </div>
          <p className="views-hint">{t.viewsHint}</p>
        </aside>
      )}

      {page === "atlas" && (
        <div className="column">
          <main id="main">
            <section className="panel" aria-labelledby="atlas-h1">
              {entry ? (
                <>
                  <p className="where">
                    <button type="button" className="back" onClick={toRegion}>
                      <span className="oi" aria-hidden="true">
                        <i />
                        <i />
                      </span>
                      <span>{t.wholeRegion}</span>
                      <kbd>{t.keyEsc}</kbd>
                    </button>
                  </p>
                  <div className="names">
                    <h1
                      id="atlas-h1"
                      tabIndex={-1}
                      className="display name"
                      data-len={lenClass}
                    >
                      {nameOf(entry)}
                    </h1>
                    <p className="name-latin">
                      <em className="latin" lang="la">
                        {entry.names.la}
                      </em>
                    </p>
                    <p className="name-other">
                      <span className="tag" aria-hidden="true">
                        {t.otherTag}
                      </span>
                      <span lang={other}>{entry.names[other]}</span>
                    </p>
                  </div>
                  {entry.state === "missing" && (
                    <p className="noshape" style={{ display: "block" }}>
                      {t.noShapeText}
                    </p>
                  )}
                  <div className="actions">
                    <button
                      type="button"
                      className="btn btn-solid"
                      aria-keyshortcuts="N"
                      onClick={() => step(1)}
                    >
                      <span>{t.nextMuscle}</span>
                      <span className="hint-key" aria-hidden="true">
                        <kbd>N</kbd>
                      </span>
                      <svg
                        className="ico"
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                      >
                        <path d="M4 10h12m-4.5-4.5L16 10l-4.5 4.5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-round"
                      aria-label={t.prevMuscle}
                      aria-keyshortcuts="P"
                      onClick={() => step(-1)}
                    >
                      <svg
                        className="ico"
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                      >
                        <path d="M16 10H4m4.5-4.5L4 10l4.5 4.5" />
                      </svg>
                      <span className="hint-key" aria-hidden="true">
                        <kbd>P</kbd>
                      </span>
                    </button>
                  </div>
                  {shaped && (
                    <div className="tools-row">
                      {!isolate && (
                        <button
                          type="button"
                          className="btn btn-line btn-small"
                          onClick={toggleHide}
                        >
                          {hidden.has(shaped) ? t.unhide : t.hide}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-line btn-small"
                        onClick={toggleIsolate}
                      >
                        {isolate ? t.isolateOff : t.isolate}
                      </button>
                    </div>
                  )}
                  {hidden.size > 0 && (
                    <p className="note">
                      {fill(t.hiddenNote, { n: hidden.size })}
                    </p>
                  )}
                  <p className="sample">{t.factsAll}</p>
                  {shaped && entry.coverage === "partial" && (
                    <p className="note">
                      {(entry.coverageReason
                        ? t.partialReasons[entry.coverageReason]
                        : undefined) ?? t.partialNote}
                    </p>
                  )}
                  {shaped && <p className="note">{t.shapeNote}</p>}
                </>
              ) : (
                <>
                  <h1 id="atlas-h1" className="display">
                    {t.regionTitle}
                  </h1>
                  <p className="lead">
                    <strong>{t.regionLeadStrong}</strong>
                    <span>
                      {fill(t.regionLead, { n: muscles.length, m: withShape })}
                    </span>
                  </p>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn btn-solid"
                      onClick={() => step(1)}
                    >
                      <span>{t.startFirst}</span>
                      <svg
                        className="ico"
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                      >
                        <path d="M4 10h12m-4.5-4.5L16 10l-4.5 4.5" />
                      </svg>
                    </button>
                  </div>
                </>
              )}
            </section>
          </main>
          <footer className="foot">
            <p>
              <span>{t.aiNote}</span> <a href={links.report}>{t.report}</a>
            </p>
            <p>
              <a href={links.credits}>{t.credit}</a>
            </p>
          </footer>
        </div>
      )}
    </div>
  );
}
