# Interface prototype

Static pages that show how Muscles should look and behave, for issue 4. The rules behind them are in [`docs/DESIGN.md`](../DESIGN.md) and the build notes for a Captain are in [`docs/specs/4-interface.md`](../specs/4-interface.md).

Nothing here is part of the site. There is no build step and no page asks the network for anything.

## Open it

Open `index.html` in a browser. It links to every screen and state. Each page has a strip at the bottom that switches the language and the state, and the same choices work in the address: `viewer.html?lang=en&state=noshape`.

| Page | States |
| --- | --- |
| `viewer.html` | `ready`, `loading`, `empty`, `error`, `noshape` |
| `muscle.html` | `ready`, `noshape`, `long` |
| `question.html` | `ready`, `invalid`, `loading`, `error`, `noshape` |
| `feedback.html` | `right`, `wrong`, `partly` |
| `session-end.html` | `done`, `empty` |
| `states.html` | `normal`, `protan`, `deutan`, `tritan` |

`states.html` shows every muscle state, pin, verdict, button, field, list row, type size and colour on one sheet. Its last three states put the sheet behind a filter that imitates a colour vision deficiency (Machado, Oliveira and Fernandes, 2009, full severity).

## What is real and what is a stand-in

- **The figure is not anatomy.** It is a mannequin of plain capsules that holds the place of the 3D model. Its "muscles" are not real muscles, and a shape that carries the name of a muscle only shows how a state looks.
- **Numbers, dates and answer history are made up.** They carry the mark "sample data".
- **Facts about biceps brachii come from sources that were opened**, listed below and on `muscle.html`. They have not passed the project's content review, so do not copy them into the site.
- **Everything else said about a muscle is filler** and carries the mark "not a fact".
- **Names of muscles** are the labels of the sources below.

## Files

| Path | What it is |
| --- | --- |
| `css/tokens.css` | Colours, type, space, shape and motion as custom properties, and the three font faces. Meant to be copied into the site. |
| `css/app.css` | The components and layouts. Meant to be carried into the site's components. |
| `css/proto.css` | Prototype only: the state strip, the "stand-in" marks, the state sheet and the list of screens. |
| `js/proto.js` | Prototype only: reads `?lang=` and `?state=`. Without it each page shows Russian in its first state. |
| `fonts/` | The three font files, their licence and their record. See `fonts/README.md`. |
| `capture.mjs` | Takes every screenshot again and checks each page. |
| `check-contrast.mjs` | Checks the colour pairs in `css/tokens.css` against WCAG AA. |
| `screenshots/` | One picture per page, state, language and size. |

The six pages were assembled once from shared fragments by a throwaway script and are now edited by hand. Each page holds both languages as paired `<span class="ru">` and `<span class="en">`, and CSS hides the one that does not match `<html lang>`. The site will not work this way: its text comes from `src/locales/`.

## Check it again

From the repository root:

```sh
node docs/design/check-contrast.mjs
node docs/design/capture.mjs
node docs/design/capture.mjs feedback   # only names that contain "feedback"
```

`capture.mjs` writes `screenshots/<page>--<state>--<language>--<size>.png`. Desktop is 1440 by 900. Phone is 390 by 844 and shows the whole page. Motion is reduced, so the pictures show the end of each transition. The colour-vision states are taken at desktop size only.

The script fails when a page scrolls sideways, logs an error, asks for a file outside this folder, or breaks an axe rule for WCAG 2.2 A and AA or axe's best practices.

Pictures are saved with a reduced palette to keep them small, so a colour in a screenshot can differ slightly from its token. Judge colour in the browser.

## Sources opened for the text in the prototype

Opened on 20 December 2026.

| Source | Used for | Licence |
| --- | --- | --- |
| Wikidata: Q201363, Q752441, Q730359, Q83379, Q130243, Q385484, Q847092, Q526403, Q301876, Q932621, Q601016, Q1758126 | Russian, English and Latin names of the muscles and of the musculocutaneous nerve; the Russian alias "бицепс" | CC0 |
| Z-Anatomy, `TA2.csv` at commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97` | TA2 numbers 2464 and 2121, and Latin and English names | CC BY-SA 4.0 |
| theodora.com, "Human Anatomy", IV. Myology, 7d. "The Muscles and Fasciæ of the Arm" | Facts about biceps brachii: origin, insertion and action in English; nerve supply and the reason for the name in both languages | The page reproduces the text of Gray's Anatomy and does not state the edition |
| Russian Wikipedia, "Двуглавая мышца плеча", revision 154915343 of 9 September 2026 | Russian facts about biceps brachii: origin, insertion, action | CC BY-SA 4.0 |
| `docs/decisions/0003-3d-model-and-coverage.md` and `docs/research/05-coverage-gaps.md` | 242 muscles, 18 without a shape, 8 schematic; styloglossus as a muscle without a shape | This repository |

Two things the sources did not settle, both shown as they are:

- None of them gave the blood supply of biceps brachii, so `muscle.html` shows the fact as missing. That is also the design for a fact without a checked source.
- The long name "levator labii superioris alaeque nasi" is the Wikidata label. TA2 entry 2082 calls the muscle "levator nasolabialis". The prototype uses the long name to test the layout, not to recommend it.
