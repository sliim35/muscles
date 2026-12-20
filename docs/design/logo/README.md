# Logo and favicon

The mark is **“m.”**: a heavy m and a full stop that is lit. Anatomists write “m.” before the Latin name of a muscle, as in *m. biceps brachii*, and Latin belongs to neither of the two languages of the product, so one mark serves «Мышцы» and “Muscles”. The owner chose it from three directions.

`chosen.png` shows it in the header, in browser tabs and as an app icon, beside what was there before. `comparison.png` is the picture the owner chose from; “B” in it is an earlier drawing of this mark.

The prototype in `docs/design/stage/` uses the mark. The app does not yet.

## Files

| File | Use |
| --- | --- |
| `logo.svg` | The mark for a dark ground: bone with a red full stop |
| `logo--light.svg` | The mark for a light ground: ink with the darker red |
| `logo--one-colour.svg` | The mark in `currentColor`, for print or one ink |
| `logo-ru.svg`, `logo-en.svg` | The mark with the name, for a dark ground |
| `logo-ru--light.svg`, `logo-en--light.svg` | The same for a light ground |
| `favicon.svg` | The small drawing on the 16 px grid. It has no ground and follows the colour scheme of the browser: ink on light, bone on dark |
| `favicon.ico` | 16, 32 and 48 px on a tile of the stage colour, for browsers that do not take SVG |
| `apple-touch-icon.png` | 180 px, square, for the iOS home screen |
| `icon-192.png`, `icon-512.png` | For the web app manifest |
| `icon-maskable-512.png` | For the manifest with `"purpose": "maskable"`. The mark stays inside the middle 60% |

```html
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

## The drawing

The full drawing is 61 units wide and 30 high.

- Three stems, 7.6 wide and 29 high, 21 apart. Two arches, each half a ring. An arch is 0.5 thinner at its top than a stem, so that the two look equal, and it rises 0.5 above the stems, as round letters do in type.
- The full stop is 8.4 across, a little wider than a stem. It stands 3 units after the last stem and sinks 0.5 under the line.
- The mark is about as heavy as Onest Black. The name beside it is Onest Medium. The difference is intended: the mark is a sign, the name is a word.

## With the name

In the header the two read “m. Мышцы” or “m. Muscles”.

- **Same baseline.** The stems of the m stand on the baseline of the name.
- **Same height.** The stems are as high as the capitals of the name. In CSS the mark is `0.731em` high at the font size of the name, which includes the round parts.
- **Gap.** Three quarters of the height of the stems, `0.53em`. That is about twice a word space, so the mark and the name do not read as one line of text.
- **Name.** Onest Medium, tracking −0.02 em. In the SVG files it is drawn as outlines, so no font has to load.

## Sizes

- **Full drawing:** from 12 px high (25 px wide). Under that the full stop closes up to the m.
- **Small drawing** (`favicon.svg`): only at 16 px and its whole multiples. Every edge lies on a pixel. Stems, arches and openings are 2 px, and the full stop is 3 px and stands 2 px apart. The m is narrower and taller than in the full drawing, because a wide, low m closes up at this size. The full stop is a square with soft corners, because a circle of 3 px turns into a cross.
- **`favicon.ico`:** the small drawing on a tile, one pixel from its edge. There the full stop is one pixel from the m and is told apart by its colour.
- **Square icons:** the mark is 62% of the width (50% when the icon may be cut to a circle). It sits in its optical centre with the full stop counted in: half way between the middle of its box and its centre of weight, which lies to the left because the full stop is light. `build.mjs` measures this.
- **Clear space:** half the height of the mark on every side.

## Colours

- **On dark:** bone `#f1ebe1`, full stop red `#f0603f`, on the stage `#0e0c0b`.
- **On light:** ink `#15110f`, full stop in the darker red `#d2401f`: 3.9:1 on bone and 4.7:1 on white.
- **One colour:** the m and the full stop in bone or in ink. The mark still reads as “m.”.

## Do not

- make the m red, or the full stop any colour but red or the colour of the m;
- move, enlarge or drop the full stop, or add a second letter;
- set the m in a font: it is a drawing, and no weight of Onest has these arches;
- turn, slant, outline or shade the mark, or fill it with a gradient;
- set the name in another typeface or weight, under the mark, or closer than the gap above;
- scale the small drawing to sizes between its multiples, or use the full drawing under 12 px high;
- put the mark straight on the model or on a picture. Use an icon with its tile.

## The directions that were not chosen

`directions/` keeps the two other ideas as small SVG files: **A**, the letter М made of four muscle bellies with one of them lit, and **C**, a muscle belly with its tendon that is also a mouse (Latin *musculus*, “little mouse”).

Ten ideas were sketched, and the stronger ones in several variants. These did not survive being looked at small, turned, mirrored and blurred: contraction as the same muscle long and short (lips or an eye), feather-shaped fibres (an ear of wheat), fan-shaped fibres (a lotus), two heads joining one tendon (a tulip), a mouse seen from above (a spade from a pack of cards), a belly with its label card (too many parts), and the ring, line and dot of before (a route, and a second search sign beside the search field).

## Likeness to known marks

This is a comparison from memory with marks that are widely known. It is not a legal trademark check, and nobody has searched a register.

A lower-case m with a full stop is a common kind of logo, and several small brands use one. No single well-known owner comes to mind. What is this product's own is the heavy round m, the red full stop on bone, and the meaning: the abbreviation that stands before every muscle name.

## Sources

- “m.” for a muscle: Wiktionary, entry “m.”, Translingual, noun: “(anatomy) muscle”, from Latin *mūsculus*. Opened on 20 December 2026: <https://en.wiktionary.org/wiki/m.>
- *mūsculus*, “literally ‘little mouse’”: Wiktionary, entry “musculus”, opened on 20 December 2026: <https://en.wiktionary.org/wiki/musculus>

Wiktionary is a dictionary written by volunteers. Before either point is told to learners, check it in a printed source.

## Building

Every shape is constructed from a few numbers in `build.mjs`. Nothing is traced. The SVG, PNG and ICO files and `chosen.png` are its output, so change the numbers and not the files.

```sh
node docs/design/logo/build.mjs
```

`wordmark.json` holds the outlines of the two names. `outline.py` made it from the Onest files in `docs/design/stage/fonts/` and needs fontTools and brotli. Onest is under the SIL Open Font License 1.1, which permits this use.
