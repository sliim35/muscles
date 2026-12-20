# Interface prototype

Static pages that show how Muscles should look and behave, for issue 4. The rules behind them are in [`docs/DESIGN.md`](../DESIGN.md) and the build notes for a Captain are in [`docs/specs/4-interface.md`](../specs/4-interface.md).

Nothing here is part of the site. There is no build step and no page asks the network for anything.

## Open it

Open `index.html` in a browser. It links to every screen and state. Each page has a strip at the bottom that switches the language and the state, and the same choices work in the address: `viewer.html?lang=en&state=noshape`.

| Page | States |
| --- | --- |
| `viewer.html` | `ready`, `loading`, `empty`, `error`, `noshape`, `gaps` |
| `muscle.html` | `ready`, `noshape`, `long` |
| `question.html` | `ready`, `invalid`, `loading`, `error`, `noshape`, `nomodel` |
| `feedback.html` | `right`, `wrong`, `partly`, `skipped`, `unknown`, and the same without the figure: `noshape-right`, `noshape-wrong`, `noshape-skipped`, `noshape-unknown`, `nomodel-right`, `nomodel-wrong`, `nomodel-skipped`, `nomodel-unknown` |
| `session-end.html` | `done`, `empty` |
| `states.html` | `normal`, `protan`, `deutan`, `tritan` |

In feedback, `skipped` is "I don't know" and `unknown` is an answer that names no muscle. `noshape` means the muscle has no 3D shape, and `nomodel` means the model did not load. `gaps` in the atlas is the list of all muscles without a shape.

`states.html` shows every muscle state, pin, verdict, button, field, list row, type size and colour on one sheet. Its last three states put the sheet behind a filter that imitates a colour vision deficiency (Machado, Oliveira and Fernandes, 2009, full severity).

Links keep the language, and a page about one muscle keeps that muscle: from the card of the muscle without a shape you reach its page and its text question. Three rows of the atlas list open a muscle page. The others stay in the list, and the note under the list says so.

## What works

- **The answer field.** Type an answer on `question.html` and press Enter. A small table in `js/keys.js` knows two muscles for each question. The right name gives "Correct" (in Russian, English or Latin for the question on the model, in Latin for a text question), the other known muscle gives "Not correct" with the comparison, any other text gives "Not correct" without one, and an empty field shows the field error. Your text is shown on the feedback page as you typed it.
- **Keys.** Enter on feedback and on the session end. In the atlas `/` goes to the search, Escape clears it, and Up and Down walk the list. The arrow keys change the standard view.
- **Pin labels.** `js/pins.js` measures every label and keeps it inside the stage: it tries the other side, a shorter leader, and then the mark alone. Change the window width to see it.
- **The phone list.** Under 720px the muscle list of the atlas opens as its own screen.

Everything else is drawn: the search does not filter, the model does not turn, and no answer is stored.

## What is real and what is a stand-in

- **The figure is not anatomy.** It is a mannequin of plain capsules that holds the place of the 3D model. Its "muscles" are not real muscles, and a shape that carries the name of a muscle only shows how a state looks.
- **Numbers, dates and answer history are made up.** They carry the mark "sample data".
- **Facts about the biceps brachii muscle come from sources that were opened**, listed below and on `muscle.html`. Each has the number of its source after it. The Russian facts follow the Russian article and the English facts the English one, so they differ in detail. They have not passed the project's content review, so do not copy them into the site.
- **Everything else said about a muscle is filler** and carries the mark "not a fact".
- **Names of muscles** come from `src/data/muscles.json` of issue 3, with its sources. Latin names are the Terminologia Anatomica 2 forms. `muscle.html?state=long` also shows the older Latin form that Russian courses print.

## Files

| Path | What it is |
| --- | --- |
| `css/tokens.css` | Colours, type, space, shape and motion as custom properties, and the three font faces. Meant to be copied into the site. |
| `css/app.css` | The components and layouts. Meant to be carried into the site's components. |
| `css/proto.css` | Prototype only: the state strip, the "stand-in" marks, the state sheet and the list of screens. |
| `js/proto.js` | Prototype only: reads `?lang=` and `?state=` and keeps the language in every link. Without it each page shows Russian in its first state. |
| `js/pins.js` | Places the pin labels. The reference for the rule in `docs/DESIGN.md`, "The pin". |
| `js/keys.js` | The keyboard routes, and the small table of answers the prototype accepts. |
| `fonts/` | The three font files, their licence and their record. See `fonts/README.md`. |
| `capture.mjs` | Takes every screenshot again and checks each page against a written list of pages and states. |
| `check-contrast.mjs` | Checks the colour pairs in `css/tokens.css` against WCAG AA. |
| `screenshots/` | One picture per page, state, language and size. |

The seven pages were assembled from shared fragments by a throwaway script that is not kept, and are edited by hand from here on. Each page holds both languages as paired `<span class="ru">` and `<span class="en">`, and CSS hides the one that does not match `<html lang>`. The site will not work this way: its text comes from `src/locales/`.

## Check it again

From the repository root:

```sh
node docs/design/check-contrast.mjs
node docs/design/capture.mjs
node docs/design/capture.mjs feedback   # only names that contain "feedback"
node docs/design/capture.mjs keyboard   # only the keyboard routes
```

`capture.mjs` writes `screenshots/<page>--<state>--<language>--<size>.png`. Desktop is 1440 by 900. Phone is 390 by 844 and shows the whole page. A phone picture of the atlas with `-list` after the state shows the muscle list open. Motion is reduced, so the pictures show the end of each transition. The colour-vision states are taken at desktop size only.

The script holds the list of pages and states that must exist, and fails when one is missing or when a page has a state that is not on the list. For each page, state and language it fails when:

- an axe rule for WCAG 2.2 A and AA or axe's best practices is broken, the page logs an error, or it asks for a file outside this folder (at 1440px and 390px);
- the page scrolls sideways, or a pin, a label, a stage card or a stage control is outside its stage or two labels overlap, measured from the real boxes at 1440, 1280, 1100, 1024, 834, 768 and 390px;
- a page that must show whole labels at a width shows marks there;
- a link drops the language, leads to a page, state or anchor that does not exist, or leaves the muscle the page is about;
- a fact has neither a source marker nor a "not a fact" mark;
- on a phone, a control is under 44px high, a source marker is under 24px, or the controls come in another order in the source than on the screen;
- a keyboard route does not end where it should. The routes are listed in `docs/specs/4-interface.md`, "What the prototype's own check covers".

Pictures are saved with a reduced palette to keep them small, so a colour in a screenshot can differ slightly from its token. Judge colour in the browser.

## Sources opened for the text in the prototype

Opened on 20 December 2026.

| No. | Source | Used for | Licence |
| --- | --- | --- | --- |
| 1 | Russian Wikipedia, "Двуглавая мышца плеча", revision 154915343 of 9 September 2026 | Russian facts about the biceps brachii muscle: heads, origin, insertion, nerve, action, the synonym "бицепс" | CC BY-SA 4.0 |
| 1 | English Wikipedia, "Biceps", revision 1383126595 of 1 November 2026 | English facts about the same muscle: origin, insertion, nerve, action, the meaning of the name, the synonym "biceps" | CC BY-SA 4.0 |
| 2 | Terminologia Anatomica 2 as Z-Anatomy's `TA2.csv` at commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`, through `src/data/muscles.json` | TA2 numbers, Latin and English names | CC BY-SA 4.0 |
| 3 | "Международная анатомическая терминология", edited by L. L. Kolesnikov, as the file of the Department of Latin of Pirogov Russian National Research Medical University, through `src/data/muscles.json` | Russian names and the older Latin names | No open licence. Only single terms are cited |
| | `docs/decisions/0003-3d-model-and-coverage.md` and `docs/research/05-coverage-gaps.md` | 242 muscles, 18 without a shape, 8 schematic; the styloglossus as a muscle without a shape | This repository |

The numbers are the source markers on the pages. Source 1 is the article in the language of the page.

Three things to know:

- Neither article gave the blood supply of the muscle in a form that could be cited, so `muscle.html` shows the fact as missing. That is also the design for a fact without a checked source.
- An English text that reproduces Gray's Anatomy was used in the first version and is gone. The page that carried it stated neither the edition nor a licence, so nothing from it remains.
- Wikipedia is not a source the project's content review accepts as final. It is here because the revision is fixed, the licence is clear and both languages have an article.
