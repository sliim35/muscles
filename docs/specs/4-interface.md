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
| `docs/design/js/pins.js` | Reference for the rule that places pin labels. Carry the rule, not the file: see [Pins](#pins-issues-7-and-14). |
| `docs/design/js/keys.js` | Reference for the keyboard routes. Its table of accepted answers knows two muscles for each question and is prototype only. |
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
| Atlas: list heading and count, search label and hint, regions, the 3D shape filter, view names, model control names, empty search, loading, error, no shape | `viewer.html` |
| Muscle page: fact labels, section titles, shape badges, study strip, missing-source line, report card | `muscle.html` |
| Session: phase names, count, end session, question, hints, field error, buttons, timer | `question.html` |
| Feedback: the four verdict words, labels of the three names, both compare legends, the lines for an answer that was not recognised and for "I don't know", the two stage messages for a text answer, next-review lines | `feedback.html` |
| Session end: titles, chart labels, legend, table, storage note | `session-end.html` |

Russian plural forms need three variants ("1 раз", "2 раза", "5 раз"). Use `Intl.PluralRules`, not string joins.

## Names and synonyms

The prototype shows the names from `src/data/muscles.json` of issue 3: Latin and English from Terminologia Anatomica 2, Russian from the official Russian terminology. The Russian names are printed as that source prints them, so "Трехглавая" and "Небно-язычная" have no "ё".

Order of the three names everywhere: the page language first, then Latin, then the other language. The Latin name is always the TA2 form.

`names.ru.printedLatin` holds the older TA98 form that Russian courses use. For about 60 of the 242 muscles it differs from the TA2 name by more than the short "M." for "Musculus": "M. levator labii superioris alaeque nasi" for "Levator nasolabialis", "M. extensor carpi radialis longus" for "Extensor radialis longus carpi". The design shows the older form as a synonym in these places and nowhere else:

| Place | What it shows | In the prototype |
| --- | --- | --- |
| Muscle page, the line under the names | "Also, in the older nomenclature:" and the older form in the Latin style, with a source marker. In both languages. The line is absent when the two forms differ only by "M." | `muscle.html?state=long` |
| Feedback, the table of names | A fourth row "Also" with the older form, under the Latin row, in the style of the other rows. Absent in the same case | Not drawn: neither sample muscle has an older form |
| List rows, pins, the compare rows | The TA2 form only. A row has room for two lines | `viewer.html` |

So answers must accept both: the TA2 Latin name, every form in `printedLatin` (the field can hold two, divided by a semicolon), each with "Musculus" or "Musculi" written in full or as "M." or "Mm.", and the Russian and English names. The search in the atlas matches the same set. Both treat "е" and "ё" as one letter. When a learner answers with the older form, the answer is correct, and the line under it says "Accepted as a synonym." as `feedback.html?state=right` does.

## What the prototype only draws

The figure in the prototype is flat SVG. Each item below needs real work, in the issue named.

### Pins (issues 7 and 14)

- Give every muscle an anchor point on its surface, chosen so that it is visible from the standard view the muscle is normally asked in.
- Each frame, project the anchor to screen coordinates and place a DOM pin there. The pin is HTML over the canvas, not drawn in WebGL, so its text is sharp and takes the design tokens.
- Place the label by the rule in `docs/design/js/pins.js`, each time the camera stops and whenever the stage changes size. Measure the label, do not guess its width: Russian names are longer. For each pin, in this order: the whole label on the side that points away from the middle of the model; the whole label on the other side; the same two sides with the short 20px leader; the mark alone. A label fits when it is 8px or more inside the stage, 8px or more from the view control, the toolbar and any other pin's dot, and 4px or more from any other label. If one pin on a stage falls back to the mark, every pin on that stage does. A pin may name the side it tries first (`data-side`): the confused muscle B starts on the side away from A.
- While the camera moves, keep the placement from the last stop and let the pin follow its anchor. Run the rule again when the movement ends, so labels do not jump from side to side in mid-turn.
- Hide the pin when its anchor faces away from the camera, and show a one-line message in the panel ("Turn the model or reset the view to see this muscle") with the reset button. A learner must never be left with a highlighted muscle they cannot see and no way to find it.
- The pin is decoration for a screen reader (`aria-hidden`). The same names are always in the panel as text.
- On a phone the label holds only the mark, and a pin without a mark is a dot. The names are in the panel under the stage.
- Measured in the prototype: in the atlas the whole label fits at every width from 1440px down to 768px. In a session, where the task panel takes 384px or more, one or two whole labels fit down to an 834px window, where the stage is 450px wide. At 768px the Russian labels that carry a mark fall back to marks, and the shorter ones still fit. The compare rows in the panel carry the names in every case.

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

- Search matches Russian, English and Latin names and their synonyms: see [Names and synonyms](#names-and-synonyms). `/` moves focus to the field when focus is not in a text field. Escape clears it.
- Up and Down move between rows from the field and inside the list. Enter opens the muscle. Rows stay ordinary links, so Tab works too.
- The list is sorted by the name in the page language. The prototype keeps one order, the Russian one, in both languages.
- The open row has `aria-current="true"`. Hovering a row or focusing it gives the muscle on the model the hover state, and the reverse.
- The region select shows the count of each region. The counts in the prototype are the real ones: 42, 52, 34, 49, 33, 19, 13. The seven regions group the fifteen `region` values of `muscles.json`: head is the six `head-*` values, "neck, pharynx and larynx" is `neck`, `pharynx` and `larynx`, "thorax and abdominal wall" is `thorax` and `abdominal-wall`.
- A second select filters by 3D shape: any, from a model, reconstructed by us, schematic, no 3D shape. "All muscles without a shape: 18" on a no-shape card opens the atlas with all regions and "No 3D shape" chosen, as `viewer.html?state=gaps` does.
- On a phone the list is a screen of its own. The search button on the stage and "Muscle list and search" on the card open it, the close button and Escape return to the model, and choosing a muscle closes it. In the prototype it opens with `:target`. In the site use one element that is shown or hidden, and move focus to the search field on opening and back to the button on closing. The stage and the card must not be reachable while the list covers them.
- A page that is about one muscle keeps that muscle in every link: the card of a muscle without a shape opens that muscle's page and its text question, not a default.

### The muscle page (issues 9 and 10)

- Write the page in the order a phone shows it: the names with the badges and the study strip, the figure, the text. On desktop the grid puts the figure on the left. Do not reorder with `order`: the keyboard would then go another way than the eye.
- The study strip speaks of facts, because the schedule is per fact: "In your reviews. The nearest fact comes back in 3 days." A muscle without a shape says that its questions are in text.
- Every fact row ends with the number of its source, and the numbered list of sources closes the page. One source can serve several facts.
- "You have confused it with" lists muscles as links to their pages. In the prototype they are plain text, and a note says why.
- The link to all muscles without a shape, the "Open in the atlas" action and the report card keep the muscle the page is about.

### The session (issues 11 to 14)

- The session bar shows the five phases from `docs/decisions/0001-learning-strategy.md`, the current one with `aria-current="step"`, and the count of questions.
- "Check" with an empty field shows the field error and keeps focus in the field. It does not count as an answer.
- After a valid answer, show feedback in place: the task panel changes and the stage keeps its camera. Move focus to "Next" and announce the verdict from a live region (`role="status"`), so Enter, Enter goes through a question.
- "I don't know" counts as a miss for the schedule. It has its own feedback: see the table under [Feedback](#feedback-issues-12-and-13).
- "Check" is the submit button of the form that holds the answer field, so Enter in the field checks the answer without script.
- The timer is off until the learner turns it on, and the choice is remembered.
- "End session" asks for confirmation in a native `<dialog>` and then goes to the session end with what was answered so far. The dialog is not drawn in the prototype: use a title, one sentence and two buttons from the button styles.
- A question whose muscle has no 3D shape becomes a text question. A question whose model failed to load offers "Try again" and "Go on with text questions", and keeps the answers already given. After "Go on with text questions" the session asks text questions until the model loads (`question.html?state=nomodel`). Every text question shows why it is in text and keeps "Try again" where it applies.
- On a phone a stage that holds only a message is as tall as the message.

### Feedback (issues 12 and 13)

Feedback depends on two things: what the learner answered, and whether the model can show the muscles. Neither may claim more than is known.

What the learner answered:

| Answer | Verdict | "Your answer" | Second muscle |
| --- | --- | --- | --- |
| The right name or a checked synonym | Correct | The text as typed. "Accepted as a synonym." when it was not the main name | None |
| Part of the name that fits more than one muscle | Nearly correct | The text as typed and one sentence with the reason and its source | None |
| The name of another muscle in the list | Not correct | The text as typed | That muscle, as B |
| Text that names no muscle in the list | Not correct | The text as typed and "We did not recognise a muscle name in this answer, so there is nothing to compare it with." | None: no pin B and no compare rows |
| "I don't know" | No answer: a neutral band with a dash, not the colour of a wrong answer | No such block. One line: "You chose 'I don't know'. Look at the answer: this question will come back." | None |

The learner's text is shown exactly as typed in every case that has text. An answer is never replaced by the name the checker matched it to.

Whether the model can show the muscles:

| Model | Stage | Comparison after naming another muscle |
| --- | --- | --- |
| Loaded, and both muscles have a shape | The correct muscle with pin A. The other muscle hatched, with pin B | "Compare on the model": rows A and B with the legend of fill and hatching |
| Loaded, and only the named muscle lacks a shape | The correct muscle with pin A | "The correct answer and yours": rows A and B as text, and the line "You cannot compare them on the model yet" with the reason |
| The correct muscle has no shape | The no-shape card: "So the answer is explained in text. The model can show this muscle once it has a shape." | The same text rows and line |
| The model did not load | The load-failure card with "Try again": "Once the model loads, it shows the correct muscle and, after a miss, the one you confused it with." | The same text rows, and "The comparison on the model opens once the model has loaded." |

So a comparison on the model is offered only when the answer names a real muscle, both muscles have shapes, and the model is loaded. "Try again" on a feedback screen loads the model and, when it succeeds, shows the same verdict on the model.

The names, "The name explained", the next-review line and both actions are the same in every row: they never depend on the figure. The prototype draws every verdict with the model, and correct, another muscle, unrecognised text and "I don't know" for both text cases. It does not draw the second row of the second table, which uses the parts of the first and third.

- Issue 12 decides which answers are "nearly correct". The design expects a short reason in plain words under the learner's answer.
- "The name explained" is a `<details>` element that is closed at first.
- "I don't know" and unrecognised text count as "not correct or no answer" in the session-end chart.

### Session end and progress (issues 13 and 15)

- Both charts are plain HTML and CSS. Each has a text alternative and a table behind "Show as a table".
- "Save a copy" is a button and starts the export of issue 15.
- The line under "Reviews in the next 7 days" says what the numbers mean for today. When nothing is due it says that new muscles are open, next to the "Learn new muscles" action. It must never offer new muscles and say they are paused on the same screen.

### What the learning strategy needs and where it goes

`docs/decisions/0001-learning-strategy.md` asks for three things that have no screen of their own in the prototype. Two are carried by parts that exist. One is open design work.

| Need | How the design carries it | Status |
| --- | --- | --- |
| A short sourced group rule and its exceptions before new muscles | A card in the task panel of the session, in the "New" phase, before the first muscle of a group. It uses the frame of `question.html`: the stage shows the muscles of the group in the highlighted state without pins, and the panel holds the group name, the rule as one or two sentences with source markers, the exceptions as a list with source markers, and one action, "Go on". Where no reliable rule exists the card is left out | The parts exist: stage, task panel, facts with markers, dock. The card itself is not drawn. A Designer checks it when issue 11 builds the "New" phase |
| A review date for each fact, not each muscle | The study strip on the muscle page speaks of facts: "In your reviews. The nearest fact comes back in 3 days." Feedback speaks of the question that was asked: "Next review in 6 days." The session-end chart counts reviews, which are facts. A row for each fact (name, origin, insertion, nerve, action, picture) with its own date goes on the Progress page | The wording is in the prototype. The per-fact rows are open design work with the Progress page |
| A gentle way back after missed days, and a pause of new muscles when reviews pile up | The screen that starts a session. It uses the layout of `session-end.html`: a title, one lead sentence, the actions, then the forecast card. After missed days the lead says how many reviews waited and that today's session takes the oldest first and stays at 20 minutes, the main action is "Start with 20 minutes", and no number is shown in the colour of an error. While reviews are over the limit that issue 11 sets, the "New" phase is left out of the session bar and one line says why | Open design work. The session start is not drawn. Until it is, the session-end screen in the "nothing due" state is the only designed entry to new muscles |

### Loading and failure (issues 2, 6 and 7)

- The loading card needs real byte counts from the model request. If the size is unknown, show the bytes received without a bar.
- The list, the muscle pages and text questions must work before the model has loaded and when it never loads.

### Error reports (issue 27)

The places a learner can report an error from are listed under "AI notice and error reports" in `docs/DESIGN.md`. Each link should carry what it knows: the muscle, the question, the learner's answer and the page language. Where the report goes is for issue 27 to decide.

## Not designed yet

These need a Designer before they are built:

- The screen that starts a session, with the return after missed days and the pause of new muscles. See the table above.
- The card that introduces a group of muscles in the "New" phase. See the table above.
- The start page and the Progress page, with a review date for each fact. The tab bar and the top bar already link to Progress.
- The "find the muscle" station, where a learner picks a muscle on the model. Only its "selected" state is designed.
- Text questions other than "write the Latin name". In English that question is close to its own answer, so the English text questions need other facts: see the finding for issue 12 below.
- A static picture for a muscle with faulty geometry, which the learning strategy allows beside a text question.
- The dialog that confirms ending a session, beyond the note above.
- The error report form and the credits page of issue 27. In the prototype the report links open the card at the foot of the muscle page, and "Sources and licences" opens a list on the index page.
- Import and export of progress beyond the one button on the session end.
- Settings, if any are added.
- A dark theme.

## Findings for other issues

- **Issue 9.** The names of issue 3 fit every layout. The longest are 46 characters in Russian (the opponens pollicis muscle), 50 in English and 54 in Latin (the lateral posterior intertransversarii colli muscles). All three are in the prototype: the first in the atlas list, the other two on `muscle.html?state=long`.
- **Issue 9.** The schema needs the older Latin form as a synonym that the interface can show, and a flag or a rule for "differs only by M.". See [Names and synonyms](#names-and-synonyms).
- **Issue 10.** The facts about the biceps brachii muscle in `docs/design/muscle.html` come from one Wikipedia article in each language, at a fixed revision. They show the format and have not passed content review. Do not copy them. The Russian and the English text differ in detail because each follows its own source.
- **Issue 10.** A fact without a checked source has a designed state. Use it and do not leave the row out, so a learner can see what is missing.
- **Issue 12.** "Write the Latin name" is a fair question in Russian and nearly gives its answer away in English, where the two names differ by one word. The question bank needs text questions on other facts for the English interface.
- **Issue 12.** The checker must report four outcomes, not three: correct, nearly correct, another muscle (with its identifier) and not recognised. "I don't know" is a fifth path that never reaches the checker.

## Tests

Each feature starts with a Playwright test of what the learner does, as `AGENTS.md` requires. For the interface, add these checks to the feature that first shows each screen:

| Check | How |
| --- | --- |
| No accessibility violations | `@axe-core/playwright` with the WCAG 2.2 A and AA tags, on every state of the screen, in both languages |
| Keyboard route | A test that completes the screen's task with the keyboard alone: open a muscle from the list, answer a question and go on |
| Reading order on a phone | The order of the controls in the source is their order on the screen at 390px |
| Labels stay inside the stage | The bounds of every pin label, measured in the page, are inside the stage and clear of each other at 1440, 1280, 1100, 1024, 834, 768 and 390px, in Russian, with the longest name |
| No sideways scroll | `scrollWidth` equals `clientWidth` at the same widths |
| Focus is visible | The focused control has an outline of 3px in `--c-focus` |
| Reduced motion | With `reducedMotion: "reduce"` the camera change and the pin reveal finish in the same frame |
| State is not colour alone | The test finds each verdict by its word and each shape state by its badge text |
| No answer is put in the learner's mouth | After "I don't know" and after text that names no muscle, the screen has no second pin, no compare rows and no muscle name the learner did not type |
| Every fact has a source | Each fact row has a source marker, the "no checked source" state, or, in a prototype, the "not a fact" mark |
| Token contrast | `node docs/design/check-contrast.mjs`. When the tokens move into `src/`, point the script at the new file and add it to `pnpm verify`. |

### What the prototype's own check covers

`node docs/design/capture.mjs` is not part of `pnpm verify`. It needs the browser that Playwright installs. It works from a list of required pages and states written at the top of the script, and it fails when a file or a state is missing or is not on that list. For every page, state and language it then checks:

- at 1440px and at 390px: axe with the WCAG 2.2 A and AA and best-practice tags, console errors, failed requests, and requests for any file outside `docs/design/`;
- at 1440, 1280, 1100, 1024, 834, 768 and 390px: sideways scroll, and the measured bounds of every pin, leader, label, stage card and stage control against the stage and against each other;
- whole labels, not marks, for the widths listed in the script for the atlas and for feedback;
- every link: the language is kept, the page, the state and the anchor it names exist, and a page about the muscle without a shape or a session in text keeps that in its links;
- every fact row: a source marker or a "not a fact" mark;
- at 390px: controls are 44px high or more, source markers are 24px or more, and the order of the controls in the source is their order on the screen.

It also walks these keyboard routes in a real browser, in both languages: Enter in the answer field with the name of another muscle, with unrecognised text, with nothing, and in both kinds of text question; Tab to "I don't know" and Enter; Enter on feedback, where focus is already on "Next"; Enter on the session end; `/`, typing, Escape, Down, Up and Enter in the atlas list; the right arrow in the standard view control; and the first Tab, which shows "Skip to content".

It does not check focus visibility, a screen reader, reduced motion beyond running with it on, the phone list opened and closed by keyboard, or anything about the 3D model. Those are for the features that build each screen.
