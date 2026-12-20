# Logo and favicon

Three directions for the owner to choose from. Nothing here is in the app or in the prototype yet.

Open `comparison.png` first. It shows each direction large, in the header of the stage, in one colour, and as a 16 and 32 px icon in a light and a dark browser tab, beside the mark the header has today.

## The three directions

| | Idea | Weak point |
| --- | --- | --- |
| **A. The letter** | М is the same letter in Russian and in English. It is made of four muscle bellies that run out into tendons, and one belly is lit, as one muscle is lit on the stage. | At 16 px the bellies flatten, and an М with one red stroke remains. |
| **B. The abbreviation** | Anatomists write "m." before the Latin name of a muscle, and Latin belongs to neither of the two languages. The full stop is lit. | A small m with a dot is a common kind of logo. |
| **C. The little mouse** | A muscle belly lying down with its tendon, which is also a mouse. Latin "musculus" is literally "little mouse". | It is nearly a blob at 16 px, and a mouse can suggest pest control. |

**Recommendation: A.** It is the only one that says "muscle" by its shape alone and still reads as the first letter of both names at 16 px.

Each folder in `directions/` holds the mark alone (`mark--`), with «Мышцы» (`ru--`) and with "Muscles" (`en--`), each for a dark ground, a light ground, and in one colour for both.

## Files of the recommended mark

| File | Use |
| --- | --- |
| `logo.svg` | The mark, for a dark ground |
| `logo-ru.svg`, `logo-en.svg` | The mark with the name, for a dark ground |
| `logo-ru--light.svg`, `logo-en--light.svg` | The same for a light ground |
| `favicon.svg` | The small drawing. It has no background and follows the colour scheme of the browser: ink on light, bone on dark |
| `favicon.ico` | 16, 32 and 48 px on a tile of the stage colour, for browsers that do not take SVG |
| `apple-touch-icon.png` | 180 px, square, for the iOS home screen |
| `icon-192.png`, `icon-512.png` | For the web app manifest |
| `icon-maskable-512.png` | For the manifest with `"purpose": "maskable"`. The mark stays inside the middle 60% |

```html
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

## Rules

- **Two drawings.** The full drawing has thin tendons and is for 24 px and larger. The small drawing in `favicon.svg` has thick tendons and is for 16 to 23 px. Nothing is smaller than 16 px.
- **Clear space.** Keep a quarter of the height of the mark free on every side. The name stands a quarter of the height of the mark away, and its capitals are 0.41 of that height.
- **Name.** Onest Medium, tracking −0.02 em, drawn as outlines so that no font has to load.
- **Colours on dark.** Bone `#f1ebe1`, and red `#f0603f` for the lit belly. The ground is the stage, `#0e0c0b`.
- **Colours on light.** Ink `#15110f`, and the darker red `#d2401f`: 3.9:1 on bone and 4.7:1 on white.
- **One colour.** All four bellies in bone or in ink. The mark must still read as М.

Do not:

- light a different belly, light more than one, or make the whole mark red;
- turn, slant, outline or shade the mark, or fill it with a gradient;
- set the name in another typeface or weight, or under the mark;
- use the full drawing under 24 px;
- put the mark straight on the model or on a picture. Use the tile.

## What was dropped

Ten ideas were sketched, and the stronger ones in several variants. These did not survive being looked at small, turned, mirrored and blurred:

- the same muscle long and short (contraction): two pointed ovals read as lips or an eye;
- feather-shaped fibres: an ear of wheat;
- fan-shaped fibres: a lotus or a leaf;
- two heads joining one tendon: a tulip;
- a mouse seen from above: a spade from a pack of cards;
- a belly without the ear, its tendon lifted like a tail: a snail;
- a belly with its label card: four parts, and too thin at 16 px;
- the ring, line and dot of today: a route or a network, and a second search sign beside the search field.

## Likeness to known marks

This is a comparison from memory with marks that are widely known. It is not a legal trademark check, and nobody has searched a register.

- **A.** Other marks are a single М or M: Motorola (tapered strokes in a circle), Gmail (an envelope in four colours) and the Moscow Metro (a red letter). This one differs by its four separate bellies and its one lit stroke on bone, but a tapered M is not new.
- **B.** A lower-case m with a full stop is used by many small brands. No single well-known owner comes to mind, which is also why it is the least distinctive.
- **C.** Mouse silhouettes belong mostly to pest control and pet shops.

## Source

Latin *mūsculus*: "From mūs ('mouse') + -culus (diminutive suffix), literally 'little mouse'", with the anatomical sense among its meanings. Wiktionary, entry "musculus", opened on 20 December 2026: <https://en.wiktionary.org/wiki/musculus>. Wiktionary is a dictionary written by volunteers. Before this origin is told to learners, check it in a printed etymological dictionary.

## Building

Every shape is constructed from a few numbers in `build.mjs`. Nothing is traced, and the SVG and PNG files are its output, so change the numbers and not the files.

```sh
node docs/design/logo/build.mjs
```

`wordmark.json` holds the outlines of the two names. `outline.py` made it from the Onest files in `docs/design/stage/fonts/` and needs fontTools and brotli. Onest is under the SIL Open Font License 1.1, which permits this use.
