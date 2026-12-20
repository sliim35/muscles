# The stage: a prototype of the interface

A static prototype of the design in [`docs/DESIGN.md`](../../DESIGN.md): one lit model on a warm dark stage. It shows five screens (Today, a muscle in the Atlas, a question, the feedback, the end of a session) with their states, in Russian and English. [`docs/specs/4-interface.md`](../../specs/4-interface.md) says what a feature takes from it, and which promises the checks here cover.

Open `index.html` from the disk. Nothing has to be installed.

| In the address | Values |
| --- | --- |
| `m` | `arrive`, `explore`, `question`, `feedback`, `end` |
| `lang` | `en` (Russian without it) |
| `view` | `front`, `back`, `left`, `right` |
| `scope` | `arm`: only the left shoulder and arm, as the app has today |
| `id` | the muscle that is open, for example `ta2-2469`. Without it the biceps brachii muscle, `ta2-2464` |
| `state` | `loading`, `error`, `empty`; `sample` with `m=explore` and an `id`: a type sample of that muscle's names |
| `result` | the kind of feedback: `right`, `nearly`, `other` (without it), `unknown`, `skip` |
| `named` | with `result=other` the muscle that was named, without it `ta2-2469`. Several IDs with commas for a name that several muscles share: `ta2-2532,ta2-2685`. An ID that the records do not have turns the result into `unknown` |
| `said` | the text that the learner typed |
| `n` | the number of the question, 1 to 18 |
| `fix`, `tries` | the corrections after the last question: how many misses are left (1 to 3), and how many of the 12 attempts of the day are used |
| `end` | with `m=end`: `early` for a session that was left |
| `answered`, `over` | with `m=end`: how many answers count in a session that was left; how many misses got no correction in one that is finished |
| `bright` | `1`: the brighter stage for a bright room |

## What is real and what is a sample

- **The names are real.** `names.js` holds the three names of all 242 muscles and which of them have no 3D shape. `make-names.mjs` writes it from `src/data/muscles.json` and `docs/model-report/report.json`; the checks fail when it is out of date.
- **The model is not three.js.** The pictures in `img/` are stills, and the camera is a 2D move over them. The live stage is `src/components/viewer/`.
- **One muscle has pictures:** the biceps brachii muscle, and the brachialis muscle for the comparison. Any other muscle opens with its names, the model at rest and a note that the prototype has no picture of it. No name is ever put on the picture of another muscle.
- **No anatomy facts.** Every fact row says "To come". The numbers on the Today screen and at the end of a session are samples.
- **The answer checker is a stand-in** for `src/lib/answers`. The sample session starts at question 17 of 18 and has three misses to correct after question 18.

## Checks and pictures

```sh
node docs/design/stage/make-names.mjs         # after the records change; then pnpm format
node docs/design/stage/capture.mjs            # every check, and the pictures in screenshots/
node docs/design/stage/capture.mjs tablet     # only pictures whose names contain "tablet"
node docs/design/stage/capture.mjs --walk     # the self-test, the keyboard walks, every name and motion
```

The command opens every screen and state in both languages at eight sizes from 1024 px wide, with a mouse and with touch, and the five screens once as a desktop zoomed to 200%. It then walks a session by keyboard and reads every name of the records as a type sample. Its header lists what it fails on, and the spec lists what it does not check. It must end with "no problems found". Phones are postponed and are not opened.

## The pictures

`img/` holds renders of the Z-Anatomy model, stored as WebP by `make-images.mjs`. It also measures, in `img/pictures.js`, where the lit muscle and its pin are, the outline of the model at rest, and how much of the muscle can be seen from each side, for the body, the region and each limb of a comparison. Nothing is retouched.

`render/stage.py` made the renders in Blender 5.3 with Cycles. It opens the model file read only and never saves it. `render/region.json` lists the objects of the shoulder and arm. The settings of the final set, passed as environment variables:

`EMIT=.25 RED=.50,.04,.018 REDR=.5 REDS=.5 SHEEN=.3 FIB=1 FIBZ=.035 FIBS=700 SPOTANG=-60 SPOTUP=.4 SPOTSIZE=.4,1.2 IVORY=.45 KEY=46 FILL=16 WORLD=.11 SPOT=17 REGION=render/region.json`

The renders themselves and the model file are not in the repository.

## Credits and licences

- **Model:** Z-Anatomy, based on BodyParts3D, CC BY-SA 4.0. The pictures are changed: lit, coloured and cropped. They carry the same licence.
- **Fonts:** Onest and Source Serif 4, SIL Open Font License 1.1 (`fonts/OFL-Onest.txt`, `fonts/OFL-Source-Serif-4.txt`).
- **Logo:** [`docs/design/logo/`](../logo/README.md).
