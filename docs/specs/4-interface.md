# 4. Interface: what the design hands to the build

Issue 4 produced a design, not a feature. [`docs/DESIGN.md`](../DESIGN.md) holds the rules, and [`docs/design/`](../design/README.md) holds a static prototype of five screens with every state. This spec says what a Captain takes from them, what the prototype only pretends to do, and how each later feature shows that it followed the design.

Nothing in `src/` changed in issue 4.

## What exists

| Path | Status |
| --- | --- |
| `docs/DESIGN.md` | The rules. Binding for every screen. |
| `docs/design/css/tokens.css` | Final. Copy it into the site unchanged. |
| `docs/design/css/app.css` | The look of every component and layout. Carry the rules over component by component. |
| `docs/design/fonts/` | Final. Three WOFF2 files, the licence and their record. |
| `docs/design/*.html` | Reference for structure, roles, labels and reading order. Not for copying whole. |
| `docs/design/css/proto.css`, `docs/design/js/proto.js` | Prototype only. Leave them behind. |
| `docs/design/capture.mjs`, `docs/design/check-contrast.mjs` | Checks for the prototype. See [Tests](#tests). |

## Carry over first

Do this in the first feature that shows a real screen (issue 7), before anything else is styled.

1. Put `tokens.css` where the site's layout loads it, for example `src/styles/tokens.css`, and import it in `src/layouts/Base.astro`. Change the font URLs to the new place.
2. Put the three font files where the site serves them, for example `public/fonts/`, together with `OFL.txt`. Add the fonts to the credits page of issue 27 with the details in `docs/design/fonts/README.md`.
3. Keep the three `@font-face` rules and their `unicode-range` as they are. They let the browser skip the Cyrillic file on an English page and the serif file on a page without a Latin term. Do not preload the fonts: `font-display: swap` shows text at once.
4. Build the top bar, the phone tab bar and the notice line in `Base.astro` from the prototype. The current layout already prints the notice from `src/locales/`: keep that wording and add the "Report an error" link beside it.
5. From then on, take every colour, size, radius and duration from a token. If a value is missing, add a token and record it in `docs/DESIGN.md` in the same pull request.

## Text

The prototype holds both languages inside each page as `<span class="ru">` and `<span class="en">`. The site must not do that. Every visible string goes into `src/locales/` in both languages, and a page renders one language.

The prototype pages are the list of strings. Both wordings were written for the design and can be used as the first version:

| Group | Where to read it |
| --- | --- |
| Navigation, language switch, skip link, notice, report links | Every page |
| Atlas: list heading and count, search label and hint, regions, view names, model control names, empty search, loading, error, no shape | `viewer.html` |
| Muscle page: fact labels, section titles, shape badges, study strip, missing-source line, report card | `muscle.html` |
| Session: phase names, count, end session, question, hints, field error, buttons, timer | `question.html` |
| Feedback: verdict words, labels of the three names, compare legend, next-review lines | `feedback.html` |
| Session end: titles, chart labels, legend, table, storage note | `session-end.html` |

Russian plural forms need three variants ("1 раз", "2 раза", "5 раз"). Use `Intl.PluralRules`, not string joins.

## What the prototype only draws

The figure in the prototype is flat SVG. Each item below needs real work, in the issue named.

### Pins (issues 7 and 14)

- Give every muscle an anchor point on its surface, chosen so that it is visible from the standard view the muscle is normally asked in.
- Each frame, project the anchor to screen coordinates and place a DOM pin there. The pin is HTML over the canvas, not drawn in WebGL, so its text is sharp and takes the design tokens.
- Choose the side: right by default, left when the anchor is in the right half of the stage or when two labels would overlap.
- Hide the pin when its anchor faces away from the camera, and show a one-line message in the panel ("Turn the model or reset the view to see this muscle") with the reset button. A learner must never be left with a highlighted muscle they cannot see and no way to find it.
- The pin is decoration for a screen reader (`aria-hidden`). The same names are always in the panel as text.
- On a phone the label holds only the mark.

### Muscle states in three.js (issues 7, 13 and 14)

The eight states and what marks each one are in "Muscle states" in `docs/DESIGN.md`. In 3D:

| State | Suggested technique |
| --- | --- |
| Rest, dimmed | Base colour from the tokens. Keep lighting soft and neutral, so the colour on screen stays near the token. |
| Hover or focus, selected | An outline around the mesh: an outline pass or an inverted-hull copy. 2px and 3px on screen. |
| Highlighted, correct | A flat colour from the tokens with a dark outline. |
| Not correct, schematic | A hatch pattern in screen space in the fragment shader, at 45° and 135°. The line spacing stays the same on screen when the camera zooms. |

Lighting changes colours, so the contrast figures in `docs/DESIGN.md` are true for the tokens and not automatically for the render. Issue 7 must sample pixels of a highlighted muscle, a resting muscle and bone from a screenshot in the standard front view and check them with the contrast formula in `docs/design/check-contrast.mjs`: highlighted against rest and against bone must stay at 3:1 or more.

Use the matching `threejs-*` skill for picking, outlines and performance.

### Standard views and model controls (issue 7)

- Four fixed cameras: front, back, left, right. The control is a native radio group, so the arrow keys work without script.
- "Reset view" returns to the standard view that is selected and to the default zoom.
- Turn and zoom buttons do what a drag and a pinch do, in fixed steps (suggested: 15° and 20%).
- Set `touch-action: none` on the canvas only, so a drag that starts outside the stage scrolls the page.
- With reduced motion the camera jumps. Otherwise it moves over `--duration-slow`.

### The muscle list (issue 7)

- Search matches Russian, English and Latin names and their synonyms. `/` moves focus to the field when focus is not in a text field. Escape clears it.
- Up and Down move between rows from the field and inside the list. Enter opens the muscle. Rows stay ordinary links, so Tab works too.
- The open row has `aria-current="true"`. Hovering a row or focusing it gives the muscle on the model the hover state, and the reverse.
- The region select shows the count of each region. The counts in the prototype are the real ones: 42, 52, 34, 49, 33, 19, 13.

### The session (issues 11 to 14)

- The session bar shows the five phases from `docs/decisions/0001-learning-strategy.md`, the current one with `aria-current="step"`, and the count of questions.
- "Check" with an empty field shows the field error and keeps focus in the field. It does not count as an answer.
- After a valid answer, show feedback in place: the task panel changes and the stage keeps its camera. Move focus to "Next" and announce the verdict from a live region (`role="status"`), so Enter, Enter goes through a question.
- "I don't know" counts as a miss and shows the same feedback as a wrong answer without the "Your answer" block.
- The timer is off until the learner turns it on, and the choice is remembered.
- "End session" asks for confirmation in a native `<dialog>` and then goes to the session end with what was answered so far. The dialog is not drawn in the prototype: use a title, one sentence and two buttons from the button styles.
- A question whose muscle has no 3D shape becomes a text question. A question whose model failed to load offers "Try again" and "Go on with text questions", and keeps the answers already given.

### Feedback (issues 12 and 13)

- Three verdicts: correct, nearly correct, not correct. Issue 12 decides which answers are "nearly correct". The design expects a short reason in plain words under the learner's answer.
- After a miss, the stage shows the correct muscle as A and the confused muscle as B, as `feedback.html?state=wrong` does. If the confused muscle has no shape, show only A.
- "The name explained" is a `<details>` element that is closed at first.

### Session end and progress (issues 13 and 15)

- Both charts are plain HTML and CSS. Each has a text alternative and a table behind "Show as a table".
- "Save a copy" starts the export of issue 15.

### Loading and failure (issues 2, 6 and 7)

- The loading card needs real byte counts from the model request. If the size is unknown, show the bytes received without a bar.
- The list, the muscle pages and text questions must work before the model has loaded and when it never loads.

### Error reports (issue 27)

The four places a learner can report an error from are listed under "AI notice and error reports" in `docs/DESIGN.md`. Each link should carry what it knows: the muscle, the question, the learner's answer and the page language. Where the report goes is for issue 27 to decide.

## Not designed yet

These need a Designer before they are built:

- The start page and the Progress page. The tab bar and the top bar already link to Progress.
- The "find the muscle" station, where a learner picks a muscle on the model. Only its "selected" state is designed.
- The dialog that confirms ending a session, beyond the note above.
- The error report form and the credits page of issue 27.
- Import and export of progress beyond the one link on the session end.
- Settings, if any are added.
- A dark theme.

## Findings for other issues

- **Issue 3 and issue 9.** Wikidata labels and TA2 disagree for at least one muscle: Wikidata Q301876 is "levator labii superioris alaeque nasi", and TA2 entry 2082 in the pinned Z-Anatomy file is "levator nasolabialis". The schema needs one preferred name and a list of synonyms for each language.
- **Issue 9.** `docs/research/03-3d-model-and-tools.md` found that 86 of 231 names have no Russian label in Wikidata. The layouts hold the longest Russian name the sources gave, 44 characters, on a 390px screen. A longer name still wraps and does not break a layout, but check any name over 50 characters on a phone.
- **Issue 10.** The facts about biceps brachii in `docs/design/muscle.html` come from two open sources and have not passed content review. Do not copy them. The source list there shows the format the design expects: a numbered list, and the number after each fact.
- **Issue 10.** A fact without a checked source has a designed state. Use it and do not leave the row out, so a learner can see what is missing.

## Tests

Each feature starts with a Playwright test of what the learner does, as `AGENTS.md` requires. For the interface, add these checks to the feature that first shows each screen:

| Check | How |
| --- | --- |
| No accessibility violations | `@axe-core/playwright` with the WCAG 2.2 A and AA tags, on every state of the screen, in both languages |
| Keyboard route | A test that completes the screen's task with the keyboard alone: open a muscle from the list, answer a question and go on |
| No sideways scroll on a phone | `scrollWidth` equals `clientWidth` at 390px, in Russian, with the longest name |
| Focus is visible | The focused control has an outline of 3px in `--c-focus` |
| Reduced motion | With `reducedMotion: "reduce"` the camera change and the pin reveal finish in the same frame |
| State is not colour alone | The test finds each verdict by its word and each shape state by its badge text |
| Token contrast | `node docs/design/check-contrast.mjs`. When the tokens move into `src/`, point the script at the new file and add it to `pnpm verify`. |

The prototype passes its own version of the first three: `node docs/design/capture.mjs` runs axe on every page, state, language and size, checks for sideways scroll and fails on any console error or request outside the folder.
