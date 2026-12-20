// One-off comparison of meshopt and Draco on the committed model files: size (raw, gzip, Brotli) and the time to
// decode in Node. Not a step of verify. Usage: node scripts/model-compare-draco.mjs
// The numbers are in docs/specs/6-arm-export.md. Decode time in Node is only a guide to the order in a browser.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { draco } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const dir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "public/models",
);
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "draco3d.encoder": await draco3d.createEncoderModule(),
  });
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
const ms = async (fn, n = 5) => {
  await fn();
  const t = performance.now();
  for (let i = 0; i < n; i++) await fn();
  return ((performance.now() - t) / n).toFixed(0);
};
for (const f of manifest.files) {
  const meshopt = new Uint8Array(readFileSync(join(dir, f.path)));
  const doc = await io.readBinary(meshopt);
  // Draco has its own quantisation: 14 bits for positions and 10 for normals, its common setting.
  await doc.transform(
    draco({ quantizePosition: 14, quantizeNormal: 10, quantizeGeneric: 8 }),
  );
  const dracoBytes = await io.writeBinary(doc);
  const row = (bytes) =>
    `${kb(bytes.length)} raw, ${kb(gzipSync(bytes).length)} gzip, ${kb(brotliCompressSync(bytes).length)} Brotli`;
  console.log(f.layer);
  console.log(
    `  meshopt: ${row(meshopt)}, decode ${await ms(() => io.readBinary(meshopt))} ms`,
  );
  console.log(
    `  draco:   ${row(dracoBytes)}, decode ${await ms(() => io.readBinary(dracoBytes))} ms`,
  );
}
