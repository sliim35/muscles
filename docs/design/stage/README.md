# The stage: a prototype of the interface

A static prototype of the design in [`docs/DESIGN.md`](../../DESIGN.md): one lit model on a warm dark stage. It shows four moments (Today, a muscle in the Atlas, a question, the answer) with their states, in Russian and English. [`docs/specs/4-interface.md`](../../specs/4-interface.md) says what a feature takes from it.

Open `index.html` from the disk. Nothing has to be installed.

| In the address | Values |
| --- | --- |
| `m` | `arrive`, `explore`, `question`, `feedback` |
| `lang` | `en` (Russian without it) |
| `view` | `front`, `back`, `left`, `right` |
| `scope` | `arm`: only the left shoulder and arm, as the app has today |
| `state` | `loading`, `error`, `noshape`, `empty` |
| `result` | `right`, `skip` (a wrong answer without it) |
| `long`, `bright` | the longest name; the brighter stage for a bright room |

## What is real and what is a sample

- **The model is not three.js.** The pictures in `img/` are stills, and the camera is a 2D move over them. The live stage is `src/components/viewer/`.
- **No anatomy facts.** Every fact row says "To come", and the numbers on the Today screen are samples.
- **Two muscles.** Only the biceps brachii and brachialis muscles have pictures. The names on the screens are there to show the layout: take real names from `src/data/muscles.json`.

## Checks and pictures

```sh
node docs/design/stage/capture.mjs            # every check, and the pictures in screenshots/
node docs/design/stage/capture.mjs tablet     # only names that contain "tablet"
```

The script opens every moment in both languages at eight sizes from 1024 px wide, with a mouse and with touch, and once as a desktop zoomed to 200%. Its header lists what it fails on. It must end with "no problems found". Phones are postponed and are not opened.

## The pictures

`img/` holds renders of the Z-Anatomy model, stored as WebP by `make-images.mjs`, which also measures where the lit muscle and its pin are (`img/pictures.js`). Nothing is retouched.

`render/stage.py` made the renders in Blender 5.3 with Cycles. It opens the model file read only and never saves it. `render/region.json` lists the objects of the shoulder and arm. The settings of the final set, passed as environment variables:

`EMIT=.25 RED=.50,.04,.018 REDR=.5 REDS=.5 SHEEN=.3 FIB=1 FIBZ=.035 FIBS=700 SPOTANG=-60 SPOTUP=.4 SPOTSIZE=.4,1.2 IVORY=.45 KEY=46 FILL=16 WORLD=.11 SPOT=17 REGION=render/region.json`

The renders themselves and the model file are not in the repository.

## Credits and licences

- **Model:** Z-Anatomy, based on BodyParts3D, CC BY-SA 4.0. The pictures are changed: lit, coloured and cropped. They carry the same licence.
- **Fonts:** Onest and Source Serif 4, SIL Open Font License 1.1 (`fonts/OFL-Onest.txt`, `fonts/OFL-Source-Serif-4.txt`).
- **Logo:** [`docs/design/logo/`](../logo/README.md).
