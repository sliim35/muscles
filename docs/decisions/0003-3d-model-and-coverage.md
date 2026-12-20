# 0003. 3D model and muscle coverage

- Status: proposed. Merging accepts the trial plan, and the model choice stays provisional until the shoulder and arm trial passes
- Date: 2026-12-20
- Evidence: [models and tools](../research/03-3d-model-and-tools.md), [coverage gaps](../research/05-coverage-gaps.md)

## Decision

- **Target: 242 named muscles, counted on one side.** The list follows the TA2 muscle chapter plus puborectalis. Heads and segments are children of one entry.
- **Reference body: Z-Anatomy**, pinned to commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`, under CC BY-SA 4.0.
- **Gaps:** fill from BodyParts3D, then Open3DModel and two tongue models, then make the last 18 shapes ourselves.
- **Viewer:** three.js with React Three Fiber and `WebGLRenderer`, published under GPL-3.0.
- **Pipeline:** scripted Blender, then glTF-Transform and meshopt, one GLB per region.

| Stage | Muscles with a shape |
| --- | ---: |
| Z-Anatomy alone | 203 (83.9%) |
| Plus other open sources | 224 (92.6%) |
| Plus shapes we make | 242 (100%) |

These counts come from names in public exports. No model has been opened yet, so a shape with the right name may still be wrong.

## Rules

- Every muscle shows one of three states: from a model, reconstructed by us, or schematic. Eight of our shapes are schematic and must look different.
- A muscle without a shape is still taught, and is listed as a gap.
- Every mesh records its TA2 ID, source, licence and state.
- Our modified model files are published under CC BY-SA 4.0 with credits and a plain download link.
- Leave out the inner ear, kidney, "Brainder" and white matter parts of Z-Anatomy. Their licences differ or are missing.

## Known problems

- The masseter and both pterygoids are far too small and need replacing.
- 52 of 705 attachment areas are on the wrong side.
- 86 muscle names have no Russian label in the sources checked.
- Open3DModel's licence was read second-hand and must be confirmed before use.
- Z-Anatomy content shared from 2027 is non-commercial only, so do not update the pinned version without a new licence check.
- Compressor urethrae and sphincter urethrovaginalis need a female pelvis, and Z-Anatomy is male.

## What would change this

If the trial misses its speed, picking or anatomy limits after one round of fixes, try merged geometry with IDs, then Babylon.js. If the meshes themselves are the problem, compare Open3DModel as the reference body.
