import { Canvas, useThree } from "@react-three/fiber";
import { Component, type ReactNode, useEffect, useState } from "react";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export interface ViewerText {
  label: string;
  noWebgl: string;
  lost: string;
}

type Status = "checking" | "ready" | "none";

function hasWebgl(): boolean {
  const probe = document.createElement("canvas");
  // three.js 0.187 needs WebGL 2.
  return Boolean(probe.getContext("webgl2"));
}

/** Orbit and zoom, and the small test interface on `window.__viewer`. */
function Rig({ onLost }: { onLost: (lost: boolean) => void }) {
  const { gl, camera, invalidate } = useThree();
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = false;
    // Keeps the camera outside the cube, and the cube large enough to see.
    controls.minDistance = 1.5;
    controls.maxDistance = 10;
    const redraw = () => invalidate();
    controls.addEventListener("change", redraw);
    const canvas = gl.domElement;
    const lose = () => onLost(true);
    const restore = () => {
      onLost(false);
      invalidate();
    };
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);

    let frames = 0;
    // Fetched now: while the context is lost, getExtension returns null.
    const ext = gl.getContext().getExtension("WEBGL_lose_context");
    const original = gl.render;
    gl.render = (s, c) => {
      frames++;
      original.call(gl, s, c);
    };
    const api = {
      camera: () => ({
        id: camera.uuid,
        position: camera.position.toArray(),
        target: controls.target.toArray(),
      }),
      frames: () => frames,
      loseContext: () => ext?.loseContext(),
      restoreContext: () => ext?.restoreContext(),
    };
    (window as unknown as { __viewer: typeof api }).__viewer = api;
    return () => {
      gl.render = original;
      controls.dispose();
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
      delete (window as unknown as { __viewer?: unknown }).__viewer;
    };
  }, [gl, camera, invalidate, onLost]);
  return null;
}

/** Shows the fallback when the renderer cannot be created. */
class Guard extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function Viewer({ text }: { text: ViewerText }) {
  const [status, setStatus] = useState<Status>("checking");
  const [lost, setLost] = useState(false);
  useEffect(() => setStatus(hasWebgl() ? "ready" : "none"), []);

  return (
    <section
      aria-label={text.label}
      style={{ height: "16rem", position: "relative", background: "#e8eaed" }}
    >
      {status === "none" && <p>{text.noWebgl}</p>}
      {status === "ready" && (
        <Guard fallback={<p>{text.noWebgl}</p>}>
          <Canvas
            frameloop="demand"
            dpr={[1, 2]}
            camera={{ position: [0, 0, 4], fov: 50 }}
            style={{ touchAction: "none" }}
          >
            <ambientLight intensity={0.8} />
            <directionalLight position={[3, 4, 5]} intensity={2} />
            <mesh>
              <boxGeometry args={[1.4, 1.4, 1.4]} />
              <meshStandardMaterial color="#c0392b" />
            </mesh>
            <Rig onLost={setLost} />
          </Canvas>
        </Guard>
      )}
      <p role="status" style={{ position: "absolute", top: 0, margin: 0 }}>
        {lost ? text.lost : ""}
      </p>
    </section>
  );
}
