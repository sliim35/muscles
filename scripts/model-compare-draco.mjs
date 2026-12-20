// One-off comparison of meshopt and Draco on the same geometry: size (raw, gzip, Brotli) and the time to decode in
// Node. Not a step of verify. Usage: node scripts/model-compare-draco.mjs
// Both encodings start from one float document made from the committed files (dequantised, with every extension
// removed), so neither file holds the other's codec. The script stops if an output needs a codec it should not.
// The numbers are in docs/specs/6-arm-export.md. Decode time in Node is only a guide to the order in a browser.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dequantize, draco, meshopt } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { COMPRESSION } from "./lib/model-gltf.mjs";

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

// The extensions a GLB names in its JSON chunk.
function extensionsOf(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const length = view.getUint32(12, true);
  const json = JSON.parse(
    new TextDecoder().decode(bytes.subarray(20, 20 + length)),
  );
  return json.extensionsUsed ?? [];
}

const kb = (n) => `${(n / 1024).toFixed(0)}`;
const ms = async (fn, n = 5) => {
  await fn();
  const t = performance.now();
  for (let i = 0; i < n; i++) await fn();
  return ((performance.now() - t) / n).toFixed(1);
};
const row = (bytes) =>
  `${kb(bytes.length)} / ${kb(gzipSync(bytes).length)} / ${kb(brotliCompressSync(bytes).length)}`;

console.log(
  "layer | codec | raw / gzip / Brotli (KB) | decode in Node (ms) | extensions used",
);
for (const f of manifest.files) {
  const source = new Uint8Array(readFileSync(join(dir, f.path)));
  const fresh = async () => {
    const doc = await io.readBinary(source);
    await doc.transform(dequantize());
    for (const ext of doc.getRoot().listExtensionsUsed()) ext.dispose();
    return doc;
  };
  const variants = [];
  {
    const doc = await fresh();
    await doc.transform(
      meshopt({
        encoder: MeshoptEncoder,
        level: COMPRESSION.level,
        quantizePosition: COMPRESSION.positionBits,
        quantizeNormal: COMPRESSION.normalBits,
        quantizeGeneric: COMPRESSION.attributeBits,
      }),
    );
    variants.push([
      "meshopt (8-bit normals)",
      await io.writeBinary(doc),
      "EXT_meshopt_compression",
      "KHR_draco_mesh_compression",
    ]);
  }
  for (const normals of [8, 10]) {
    const doc = await fresh();
    await doc.transform(
      draco({
        quantizePosition: COMPRESSION.positionBits,
        quantizeNormal: normals,
        quantizeGeneric: 8,
      }),
    );
    variants.push([
      `draco (${normals}-bit normals)`,
      await io.writeBinary(doc),
      "KHR_draco_mesh_compression",
      "EXT_meshopt_compression",
    ]);
  }
  for (const [name, bytes, needs, forbidden] of variants) {
    const used = extensionsOf(bytes);
    if (!used.includes(needs) || used.includes(forbidden))
      throw new Error(`${f.layer} ${name}: uses ${used.join(", ")}`);
    console.log(
      `${f.layer} | ${name} | ${row(bytes)} | ${await ms(() => io.readBinary(bytes))} | ${used.join(", ")}`,
    );
  }
}
