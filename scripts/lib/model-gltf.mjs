// Writes and reads the GLB files of the model export with glTF-Transform and meshopt.
// One scene, one node for each mesh, one material for each layer, no textures. See docs/specs/6-arm-export.md.
import { Document, NodeIO } from "@gltf-transform/core";
import {
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

export const COMPRESSION = {
  extension: "EXT_meshopt_compression",
  quantization: "KHR_mesh_quantization",
  positionBits: 14,
  normalBits: 8,
  attributeBits: 8,
  level: "high",
};

export function makeIo() {
  return new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({
      "meshopt.encoder": MeshoptEncoder,
      "meshopt.decoder": MeshoptDecoder,
    });
}

// meshes: [{ id, extras, pos, normal, tri, attribute: { name, values (0 or 1 per vertex) } | null }]
// material: { name, baseColor: [r, g, b, a], doubleSided }
export async function writeGlb(input) {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const doc = buildDocument(input);
  await doc.transform(
    meshopt({
      encoder: MeshoptEncoder,
      level: COMPRESSION.level,
      quantizePosition: COMPRESSION.positionBits,
      quantizeNormal: COMPRESSION.normalBits,
      quantizeGeneric: COMPRESSION.attributeBits,
    }),
  );
  return makeIo().writeBinary(doc);
}

// The document of float meshes, before any compression: one scene, a node and a mesh for each input mesh.
export function buildDocument({ sceneName, meshes, material, copyright }) {
  const doc = new Document();
  doc.getRoot().getAsset().copyright = copyright;
  const buffer = doc.createBuffer();
  const mat = doc
    .createMaterial(material.name)
    .setBaseColorFactor(material.baseColor)
    .setMetallicFactor(0)
    .setRoughnessFactor(0.6)
    .setDoubleSided(material.doubleSided);
  const scene = doc.createScene(sceneName);
  for (const m of meshes) {
    const prim = doc
      .createPrimitive()
      .setMaterial(mat)
      .setAttribute(
        "POSITION",
        doc
          .createAccessor(`${m.id}-position`)
          .setType("VEC3")
          .setArray(m.pos)
          .setBuffer(buffer),
      )
      .setAttribute(
        "NORMAL",
        doc
          .createAccessor(`${m.id}-normal`)
          .setType("VEC3")
          .setArray(m.normal)
          .setBuffer(buffer),
      )
      .setIndices(
        doc
          .createAccessor(`${m.id}-indices`)
          .setType("SCALAR")
          .setArray(m.tri)
          .setBuffer(buffer),
      );
    if (m.attribute) {
      const bytes = Uint8Array.from(m.attribute.values, (v) => (v ? 255 : 0));
      prim.setAttribute(
        m.attribute.name,
        doc
          .createAccessor(`${m.id}-${m.attribute.name}`)
          .setType("SCALAR")
          .setArray(bytes)
          .setNormalized(true)
          .setBuffer(buffer),
      );
    }
    const mesh = doc.createMesh(m.id).addPrimitive(prim);
    const node = doc.createNode(m.id).setMesh(mesh).setExtras(m.extras);
    scene.addChild(node);
  }
  return doc;
}

// Reads a GLB back and returns, for each node, the decoded mesh in world space.
export async function readGlb(bytes) {
  await MeshoptDecoder.ready;
  const doc = await makeIo().readBinary(bytes);
  const nodes = [];
  const usedAccessors = new Set();
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const posAcc = prim.getAttribute("POSITION");
      const pos = new Float32Array(posAcc.getCount() * 3);
      const v = [0, 0, 0];
      for (let i = 0; i < posAcc.getCount(); i++) {
        posAcc.getElement(i, v);
        // world = M * v with a column-major matrix
        pos[i * 3] =
          world[0] * v[0] + world[4] * v[1] + world[8] * v[2] + world[12];
        pos[i * 3 + 1] =
          world[1] * v[0] + world[5] * v[1] + world[9] * v[2] + world[13];
        pos[i * 3 + 2] =
          world[2] * v[0] + world[6] * v[1] + world[10] * v[2] + world[14];
      }
      const attributes = {};
      for (const semantic of prim.listSemantics()) {
        if (!semantic.startsWith("_")) continue;
        const acc = prim.getAttribute(semantic);
        attributes[semantic] = Uint8Array.from(
          { length: acc.getCount() },
          (_, i) => (acc.getScalar(i) > 0.5 ? 1 : 0),
        );
      }
      const nAcc = prim.getAttribute("NORMAL");
      const used = new Set(
        [prim.getIndices(), ...prim.listAttributes()].filter(Boolean),
      );
      for (const a of used) usedAccessors.add(a);
      const accessorNames = { indices: prim.getIndices()?.getName() };
      for (const sem of prim.listSemantics())
        accessorNames[sem] = prim.getAttribute(sem).getName();
      nodes.push({
        accessorNames,
        mode: prim.getMode(),
        distinctAccessors: used.size,
        referencedAccessors: [
          prim.getIndices(),
          ...prim.listAttributes(),
        ].filter(Boolean).length,
        name: node.getName(),
        meshName: mesh.getName(),
        extras: node.getExtras(),
        material: prim.getMaterial()?.getName() ?? null,
        translation: node.getTranslation(),
        scale: node.getScale(),
        pos,
        normalCount: nAcc ? nAcc.getCount() : 0,
        tri: Uint32Array.from(prim.getIndices().getArray()),
        attributes,
        primitives: mesh.listPrimitives().length,
      });
    }
  }
  const root = doc.getRoot();
  return {
    nodes,
    nodeCount: root.listNodes().length,
    meshNames: root.listMeshes().map((m) => m.getName()),
    accessorCount: root.listAccessors().length,
    unreferencedAccessors: root
      .listAccessors()
      .filter((a) => !usedAccessors.has(a)).length,
    sceneNodes: root
      .listScenes()
      .flatMap((sc) => sc.listChildren().map((n) => n.getName())),
    extensionsUsed: root.listExtensionsUsed().map((e) => e.extensionName),
    textures: root.listTextures().length,
    materials: root.listMaterials().map((m) => m.getName()),
    scenes: root.listScenes().length,
    generator: root.getAsset().generator,
  };
}
