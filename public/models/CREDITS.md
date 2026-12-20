# Credits and licence of the 3D model files

The `.glb` files in this folder are **modified copies** of the Z-Anatomy human model. They are shared under the
**Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0)**:
<https://creativecommons.org/licenses/by-sa/4.0/>. You may copy, change and redistribute them under the same licence,
with these credits. They are plain files: nothing in them is encrypted or locked.

## Where they come from

- **Z-Anatomy**, "the libre 3D atlas of anatomy", <https://github.com/Z-Anatomy/Models-of-human-anatomy>, file
  `Z-Anatomy.zip` (`Startup.blend`) at commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`. CC BY-SA 4.0.
  3D models and anatomy (human): Kousaku Okubo and Gauthier Kervyn. Licence and credits document:
  <https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit>.
- **BodyParts3D**, The Database Center for Life Science, <https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html>,
  which Z-Anatomy's human model is built on. CC BY 4.0 on its current licence page; older project pages say CC BY-SA 2.1
  Japan. Original model by Kousaku Okubo. We release our copies under CC BY-SA 4.0, which satisfies both.

Not used, because their licences differ or are missing: the inner ear (CC BY-NC-SA 4.0, University of Dundee), the
kidney (CC BY-NC 4.0, Lissie Cowley), and the parts named "Brainder" and "White matter" (University of Washington, no
licence stated). The build refuses to export them.

## What we changed

- Took only a list of named meshes of the left upper limb: 40 muscles (51 meshes), the bones of the shoulder girdle,
  arm, forearm and hand, a light set of trunk bones for orientation, and the attachment areas of those muscles.
- Applied every object's transform and modifiers, turned the model to the glTF axes (Y up, front +Z, left +X) and
  fixed the face direction of mirrored objects.
- Simplified each mesh by an error limit of 0.15 to 0.4 mm (1 mm for the trunk bones), recomputed smooth normals, and
  kept the model's own marking of tendon (muscles) and cartilage (bones) as a vertex attribute.
- Moved three attachment areas that the model names left but places on the right, by mirroring them on the midline
  (`state: reconstructed` in the manifest).
- Compressed the files with meshopt and quantised positions to 14 bits.
- Gave every mesh an ID, its TA2 number, source, licence and state. See `manifest.json`.

## Plain download links

- These files: the file names and sizes are in [`manifest.json`](manifest.json), and every `.glb` listed there can be
  downloaded from this folder at its address.
- The script that makes them from the model, and the specification: the source repository of this site (the one these files are served from), in
  `scripts/model-build.mjs` and `docs/specs/6-arm-export.md`.
- The unmodified source: the repository above, at the commit above.

The anatomy is as the model has it. It has not been checked against an anatomy text.
