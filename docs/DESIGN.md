---
name: Muscles
description: An atlas plate that asks questions. A calm, light interface for medical students who learn every human muscle on a 3D body, in Russian or English with Latin terms.
colors:
  page: "#e8f1ec"
  panel: "#fbfdfc"
  inset: "#ddeae3"
  shell: "#2a1c49"
  text: "#211a34"
  text-soft: "#514c61"
  on-shell: "#f8f8fc"
  on-shell-soft: "#c5c0dc"
  on-action: "#fbfdfc"
  line: "#c9d4cf"
  line-strong: "#6a7871"
  action: "#5b2c9b"
  action-hover: "#441a79"
  action-tint: "#eae3fd"
  focus: "#5b2c9b"
  focus-on-shell: "#d4c2fe"
  bone: "#e5dac1"
  bone-edge: "#877860"
  muscle: "#d49a95"
  muscle-edge: "#8b504c"
  muscle-dim: "#e6cecb"
  muscle-hover: "#c07973"
  highlight: "#5b2c9b"
  selected: "#beabea"
  right: "#046450"
  right-text: "#004939"
  right-tint: "#d1f4e8"
  wrong: "#cf5604"
  wrong-edge: "#7f2300"
  wrong-text: "#882700"
  wrong-tint: "#ffe7dd"
  partly: "#e0af3b"
  partly-text: "#694501"
  partly-tint: "#fdeec5"
typography:
  display:
    fontFamily: Source Sans 3
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: Source Sans 3
    fontSize: 1.625rem
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: Source Sans 3
    fontSize: 1.375rem
    fontWeight: 700
    lineHeight: 1.2
  lead:
    fontFamily: Source Sans 3
    fontSize: 1.1875rem
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: Source Sans 3
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Source Sans 3
    fontSize: 0.9375rem
    fontWeight: 600
    lineHeight: 1.35
  caption:
    fontFamily: Source Sans 3
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.35
  latin:
    fontFamily: Source Serif 4
    fontStyle: italic
    fontWeight: 400
    lineHeight: 1.3
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  full: 999px
spacing:
  "1": 0.25rem
  "2": 0.5rem
  "3": 0.75rem
  "4": 1rem
  "5": 1.5rem
  "6": 2rem
  "7": 3rem
  "8": 4rem
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    rounded: "{rounded.md}"
    height: 2.75rem
  button-default:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    borderColor: "{colors.line-strong}"
    rounded: "{rounded.md}"
    height: 2.75rem
  input:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    borderColor: "{colors.line-strong}"
    rounded: "{rounded.md}"
    height: 2.75rem
  answer-input:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    borderColor: "{colors.line-strong}"
    rounded: "{rounded.md}"
    height: 3.25rem
  pin:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    borderColor: "{colors.text}"
    rounded: "{rounded.full}"
  panel:
    backgroundColor: "{colors.panel}"
    borderColor: "{colors.line}"
    rounded: "{rounded.lg}"
  shell:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.on-shell}"
    height: 3.5rem
---

# Muscles design system

The values above are the same ones in [`docs/design/css/tokens.css`](design/css/tokens.css). That file is the source: copy it into the site, and change a value there and here together. The working prototype is in [`docs/design/`](design/README.md), with a screenshot of every screen in [`docs/design/screenshots/`](design/screenshots/). What a Captain still has to build is in [`docs/specs/4-interface.md`](specs/4-interface.md).

## Overview

**An atlas plate that asks questions.** A student opens Muscles at a desk beside a paper atlas, or on a phone in a bright corridor ten minutes before a practical exam. So the interface is light, flat and quiet, and the body is the only thing on the screen with strong colour.

Three ideas carry the whole design:

1. **The pin.** An anatomical plate names a structure with a dot on it, a straight line and a label. Every screen does the same: the dot sits on the muscle, the line leads out, and the label carries a name, a letter or a sign. The pin is what makes a muscle state readable without colour and without turning the model.
2. **Violet means "this one".** One violet marks the muscle a screen is about, the main button, links and the focus ring. It is used for nothing else, so a learner never has to ask what a violet thing is.
3. **Three names, three voices.** The name in the learner's language is set in bold sans. The Latin term is set in serif italic, as Russian and English textbooks print it. The name in the other language is set small and soft.

The interface is in Russian or English. Russian text runs about a third longer, so every layout was drawn with the Russian text first and with the longest muscle names in the project's list: 46 characters in Russian, 50 in English and 54 in Latin.

### What a learner sees

| Screen | Prototype | Desktop | Phone |
| --- | --- | --- | --- |
| Atlas | `viewer.html` | [picture](design/screenshots/viewer--ready--ru--desktop.png) | [picture](design/screenshots/viewer--ready--ru--phone.png) |
| Muscle page | `muscle.html` | [picture](design/screenshots/muscle--ready--ru--desktop.png) | [picture](design/screenshots/muscle--ready--ru--phone.png) |
| Recall question | `question.html` | [picture](design/screenshots/question--ready--ru--desktop.png) | [picture](design/screenshots/question--ready--ru--phone.png) |
| Feedback | `feedback.html` | [picture](design/screenshots/feedback--wrong--ru--desktop.png) | [picture](design/screenshots/feedback--wrong--ru--phone.png) |
| Session end | `session-end.html` | [picture](design/screenshots/session-end--done--ru--desktop.png) | [picture](design/screenshots/session-end--done--ru--phone.png) |
| Every state on one sheet | `states.html` | [picture](design/screenshots/states--normal--ru--desktop.png) | [picture](design/screenshots/states--normal--ru--phone.png) |

## Colors

Colours were chosen in OKLCH and are stored as hex so every browser shows the same value. There is one theme, a light one. A dark theme is not designed: the muscle states were tuned against a light stage, and a second theme would need all of them tuned and checked again.

### Surfaces and text

| Token | Value | Use |
| --- | --- | --- |
| `--c-page` | `#e8f1ec` | The stage behind the model and the page background. A pale surgical-drape green: the muscle rose is its complement, so the body stands out without a dark background. |
| `--c-panel` | `#fbfdfc` | Reading surfaces: lists, the muscle card, the answer panel. |
| `--c-inset` | `#ddeae3` | A hovered row, a disabled field, the loading skeleton. |
| `--c-shell` | `#2a1c49` | The top bar. The one dark surface. It frames the page and holds navigation and session progress. |
| `--c-text` | `#211a34` | Text. 16.29:1 on a panel, 14.44:1 on the page. |
| `--c-text-soft` | `#514c61` | Secondary text. 8.04:1 on a panel, 7.13:1 on the page. |
| `--c-on-shell`, `--c-on-shell-soft` | `#f8f8fc`, `#c5c0dc` | Text on the top bar. 14.57:1 and 8.78:1. |
| `--c-line` | `#c9d4cf` | Dividers. Decoration only: nothing depends on seeing them. |
| `--c-line-strong` | `#6a7871` | Borders of fields and buttons. 4.53:1 on a panel, 4.02:1 on the page. |

### Action and focus

| Token | Value | Use |
| --- | --- | --- |
| `--c-action` | `#5b2c9b` | The main button, links, the open row's mark. Light text on it is 9.02:1. As link text it is 9.02:1 on a panel and 8.00:1 on the page. |
| `--c-action-hover` | `#441a79` | The main button under the pointer. |
| `--c-action-tint` | `#eae3fd` | The open row in a list. |
| `--c-focus` | `#5b2c9b` | The focus ring: 3px, 2px away from the control. |
| `--c-focus-on-shell` | `#d4c2fe` | The focus ring on the top bar. 9.51:1. |

### The body

| Token | Value | Use |
| --- | --- | --- |
| `--c-bone` | `#e5dac1` | Bone. Ivory, close to the stage in lightness on purpose, so bone recedes and muscles lead. Its edge `--c-bone-edge` `#877860` is 3.73:1 on the stage. |
| `--c-muscle` | `#d49a95` | A muscle at rest. A muted clay rose, not red: red is kept for nothing, so no state has to compete with the tissue colour. Its edge `--c-muscle-edge` `#8b504c` is 5.44:1 on the stage and 4.52:1 on bone. |
| `--c-muscle-dim` | `#e6cecb` | The muscles around an answer, pushed back. |
| `--c-muscle-hover` | `#c07973` | A muscle under the pointer, with a dark outline. |
| `--c-highlight` | `#5b2c9b` | The muscle a screen is about. 3.89:1 against a resting muscle, 6.64:1 against bone, 8.00:1 against the stage. |
| `--c-selected` | `#beabea` | A learner's choice that has not been checked. Always with a 3px violet outline, 4.48:1 on its own fill. |

### Verdicts

Each verdict has three values: a fill for shapes, a dark value for text and signs, and a tint for the banner.

| Verdict | Fill | Text and sign | Tint | Text on tint |
| --- | --- | --- | --- | --- |
| Correct | `--c-right` `#046450` | `--c-right-text` `#004939` | `--c-right-tint` `#d1f4e8` | 8.85:1 |
| Nearly correct | `--c-partly` `#e0af3b` | `--c-partly-text` `#694501` | `--c-partly-tint` `#fdeec5` | 7.43:1 |
| Not correct | `--c-wrong` `#cf5604` | `--c-wrong-text` `#882700` | `--c-wrong-tint` `#ffe7dd` | 7.58:1 |

Green and vermilion were chosen over green and red because that pair stays apart for most colour-blind learners. It is still the weakest pair in the palette, which is why a verdict is never told by colour: see [Muscle states](#muscle-states).

"No answer" is not a verdict colour. Its band uses the neutral tokens: `--c-inset` for the fill, `--c-text-soft` for the border and the sign, `--c-text` for the words (14.03:1 on the fill).

`node docs/design/check-contrast.mjs` checks 44 pairs from the token file and fails if one drops under WCAG AA. Two pairs fail and are forbidden: dark text on the vermilion fill (3.95:1) and light text on the amber fill (1.98:1).

## Typography

| Family | Role | File | Size |
| --- | --- | --- | --- |
| Source Sans 3, variable weight | All interface and body text, in Latin and Cyrillic | `source-sans-3-latin-wght-normal.woff2`, `source-sans-3-cyrillic-wght-normal.woff2` | 28.9 KB and 18.5 KB |
| Source Serif 4 Italic, variable weight | Latin anatomical terms only | `source-serif-4-latin-wght-italic.woff2` | 51.6 KB |

Both are under the SIL Open Font License 1.1, which allows self-hosting. The files are the unmodified subsets from `@fontsource-variable/source-sans-3` 5.3.2 and `@fontsource-variable/source-serif-4` 5.3.2. Versions, checksums and the licence text are in [`docs/design/fonts/`](design/fonts/README.md). The three files weigh 99 KB together, and a Russian page that shows no Latin term loads 47 KB.

Why these two:

- **Source Sans 3** has narrow, even Cyrillic. Russian muscle names are long, and in a rendered specimen beside five other families (Golos, Onest, PT Sans, Geologica, Commissioner) it set them the most compactly without looking condensed. One variable file per script covers every weight.
- **Source Serif 4 Italic** gives Latin its own voice. A learner can find the Latin term on any screen by shape alone, and it matches how anatomy books print it.
- The serif has no Cyrillic subset on purpose. Russian text never uses it.

### Scale

Seven sizes. The smallest text in the product is 14px.

| Token | Size | Use |
| --- | --- | --- |
| `--text-display` | 32px | The muscle name on its page, the title of the session end |
| `--text-headline` | 26px | The question and the verdict word |
| `--text-title` | 22px | Section headings, the muscle name in a card, the Latin term on a muscle page |
| `--text-lead` | 19px | The line under a page title |
| `--text-body` | 17px | Reading text and facts |
| `--text-label` | 15px | Buttons, list rows, field labels, the notice |
| `--text-caption` | 14px | Hints, counters, axis labels |

Line height is 1.2 for headings, 1.35 for interface text and 1.5 for reading text. Weights are 400, 600 and 700. Reading text is at most 68 characters wide.

### Rules for names

- Show the name in the page language first, the Latin term under it in serif italic with `lang="la"`, and the name in the other language third. This order holds everywhere, the table of names in feedback included.
- In feedback, show all three with a label for each language.
- The Latin term is the Terminologia Anatomica 2 form. Where the older form that Russian courses print differs by more than "M." for "Musculus", show it as a synonym: on the muscle page as a line "Also, in the older nomenclature:", and in feedback as a fourth row "Also". Do not show it in list rows or on pins.
- Print a Russian name as its source prints it. Search and answers treat "е" and "ё" as one letter.
- Never shorten a name with an ellipsis. Names wrap. Headings use `text-wrap: balance`.
- Mark every Latin term `lang="la"` and every name in the other language with its `lang`, so a screen reader pronounces it correctly.
- Use tabular numbers for counters, sizes and dates.

## Layout

Space is on a 4px base: `--space-1` to `--space-8` are 4, 8, 12, 16, 24, 32, 48 and 64px. Use the tokens for the space between and around components.

Inside a component the 4px step is sometimes too coarse. The style sheet uses three kinds of smaller value, inside one component and never between two:

| Value | Use |
| --- | --- |
| 2px | The gap between parts that read as one thing: the options inside the frame of the view control and the toolbar, the parts of the answers bar, the two lines of one name or one answer, the icon and the word of a tab |
| 6px | The gap between an icon or a sign and its text on one line (badge, link, phase pill, field error, a `details` summary), and between a label and its field |
| 5px and 10px | The padding of parts with fully round ends, where the round end needs less room than the text end: pin label, badge, phase pill, key hint. 5px also brings a source marker to its 24px target |

Do not add a fourth kind without recording it here.

Two breakpoints, both set by when the content stops fitting:

| Name | Width | What changes |
| --- | --- | --- |
| Desktop | 1100px and wider | Three columns in the atlas, two in a session and on a muscle page |
| Medium | 720px to 1099px | The atlas keeps the list beside the stage and moves the muscle card under the stage |
| Phone | under 720px | One column. Navigation moves to a bar at the bottom |

One more width matters for a single component: under 1280px the session bar shows only the current phase, as "1/5 · Review", because the five Russian labels no longer fit in one line.

Reading order is the order on the screen at every width. Where a phone shows parts in another order than a desktop does, the source follows the phone and the desktop layout places the parts with the grid: the muscle page is written as names, figure, text.

### Atlas

Desktop: the list (272 to 320px), the stage (the rest) and the muscle card (304 to 360px). The page is exactly one screen high. The list and the card scroll inside their own columns, and the stage never scrolls.

Phone: the stage comes first, at 52% of the screen height and at most 432px, and the muscle card follows. The list is a screen of its own with the search and both filters. The search button on the stage and "Muscle list and search" on the card open it, and its close button returns to the model. While the list is open, the stage and the card are not on the screen and cannot take focus.

The list has two filters under the search: the region and the 3D shape (any, from a model, reconstructed by us, schematic, no 3D shape).

### Session

Desktop: the stage on the left, the task panel (384 to 480px) on the right. The panel has a body that scrolls and a dock at the bottom that holds the main action, so "Check" and "Next" are always in the same place and always visible.

Phone: the stage, then the task. The dock sticks to the bottom of the screen above the thumb.

The top bar turns into a session bar: the five phases of a session, the count of questions, the language switch and a button that ends the session, in that order. Under 1280px it shows only the current phase, as "1/5 · Review".

In the dock the main action takes the room that is left, and the second action keeps its words on one line.

### Muscle page

Desktop: the figure stays in view on the left while the names and the text scroll on the right. Phone: names, the study strip, the figure, then the text. The source is written in the phone order.

### The stage

- The standard view control sits at the top left. The model controls sit at the bottom centre.
- Controls on the stage are white cards with a border, so they read over any part of the body.
- The stage holds nothing else except pins and one message when there is no model to show.
- On a phone a stage that holds only a message (`stage--card`) is as tall as the message.

## Elevation & Depth

There are no shadows and no blur. Depth is shown three ways:

- **Tone.** A panel is lighter than the page. The top bar is dark.
- **Lines.** A 1px `--c-line` divides surfaces that touch. A 1px `--c-line-strong` outlines anything that can be pressed.
- **Stacking on the stage.** From back to front: the model, pins, controls, a message card.

A flat interface keeps the 3D body as the only thing with shading, and it costs nothing to draw on a slow phone.

## Shapes

| Token | Value | Use |
| --- | --- | --- |
| `--radius-sm` | 6px | Key hints |
| `--radius-md` | 8px | Buttons and fields |
| `--radius-lg` | 12px | Panels and cards |
| `--radius-full` | 999px | Pins, badges, the phase pill |

Every control is at least 44px high (`--size-control`). The answer field and the buttons in the dock are 52px (`--size-control-large`). Two exceptions:

- On desktop only, the options of the view control and the buttons of the model toolbar are 38px high inside a 44px frame. On a phone they are 44px.
- A source marker such as `[1]` and a link inside a sentence stay in the line of text. A source marker has padding that makes its target 24px by 24px, the WCAG 2.2 minimum. A link that stands on its own line, in a list or a row, is 44px high on a phone.

Icons are simple 1.75px line drawings on a 24px grid, shown at 20px and coloured by the text around them. An icon never stands alone as the only label of an action, except the four model controls and the end-session button on a phone, which have a hidden text name.

## Components

All of these are in `docs/design/css/app.css` and on `states.html`.

### The pin

A pin has a dot, a leader line and a label.

- The dot is 16px with a 2px white ring and sits on the muscle.
- The leader is a straight horizontal 2px line, 56px long, or 20px where room is short and on a phone.
- The label is a white pill with a 2px dark border. It holds a round mark and the name over the Latin term. A label is at most 272px wide, and a longer name wraps inside it.
- The mark carries the meaning: `?` for the muscle being asked, a check for a correct answer, a half-filled circle for a nearly correct one, and letters `A` and `B` when two muscles are compared. A pin that only names the open muscle has no mark.
- A second pin, B, appears only for a muscle the learner named. "I don't know" and an answer that names no muscle leave the correct muscle with one pin and no letter.

A label never leaves the stage and never covers a control, another label or another pin's dot. The stage clips, so a label that does not fit must move. The label is measured and placed in this order (`pin--left`, `pin--short`, `pin--mark`):

1. The whole label on the side that points away from the middle of the model.
2. The whole label on the other side.
3. The same two sides with the 20px leader.
4. The mark alone, with the 20px leader. A pin without a mark becomes a dot.

A label keeps 8px from the stage edge, the controls and other dots, and 4px from another label. If one pin on a stage comes to step 4, every pin on that stage does, so two answers are never labelled in two ways. On a phone every pin starts at step 4. The names are always in the panel as text, with the same letters, so nothing is lost when a label shrinks.

### Buttons

| Kind | Look | Use |
| --- | --- | --- |
| Primary | Violet fill, light text | The one main action of a screen |
| Default | White fill, dark border | Other actions |
| Quiet | No fill, violet text | Minor actions inside a panel |
| On the top bar | No fill, light border and text | "End session" |

States: under the pointer the fill darkens. Focus shows the ring. A disabled button has a pale fill and soft text and keeps its place. A busy button keeps its place, changes its label to a verb with an ellipsis ("Checking…") and gets `aria-busy`. There are no spinners.

A key hint (`kbd`) sits inside a button when a key triggers it. Key hints are hidden on touch devices.

### Fields

A label above, the field, then a hint. An error replaces nothing: the border turns dark vermilion, and a line with a warning sign appears between the field and the hint. The search field shows its key hint, `/`, inside the field.

### Standard view control

A group of four radio buttons: Front, Back, Left, Right. It is always on the stage, because the standard views are what an exam shows. The arrow keys move between the options.

### List row

A mark, the name, the Latin term under it and, when needed, a shape badge. The open row has a tint and its mark changes from a ring to a pin. A row is at least 56px high and is one link.

### Shape badge

Says where a muscle's 3D shape comes from. Each badge has its own icon and words:

| Badge | Meaning |
| --- | --- |
| 3D shape from a model | The shape comes from the reference model |
| Shape reconstructed by us | We made the shape from sources |
| Schematic shape | The shape shows position and direction, not true form |
| No 3D shape | There is no shape yet. Dashed border |

A dashed border always means "something is missing here".

### Verdict

A banner with a 2px border, a tint, a round sign and one or two words: "Correct", "Nearly correct" or "Not correct". The sign and the word carry the verdict. The colour repeats it.

"I don't know" gets a fourth band in the neutral colours, with a dash and the words "No answer". It counts as a miss for the schedule, and it is not shown as a wrong answer: the learner gave none.

Under the band, "Your answer" shows the learner's text exactly as typed. Text that names no muscle is followed by one sentence that says so. The screen never shows a muscle name as the learner's answer unless the learner typed it.

### Feedback without the model

When the correct muscle has no 3D shape, or the model did not load, the stage holds one card that says why the answer is explained in text and when the model will show it. The names, the explanation and the actions do not change. After the learner named another muscle, the two muscles are compared as two text rows, A and B, with a line that says when a comparison on the model is possible. On a phone such a stage is as tall as its card.

### Fact list

A label on the left and the fact on the right, on a phone one above the other. Every fact ends with the number of its source as a link. A fact without a checked source is not shown as text: the row says "There is no checked source yet, so this fact is not published."

### Charts

- **Answers** on the session end: one bar split into three parts, each with its sign and its number inside, and a legend under it in the same order. The third part is "Not correct or no answer". The number in the amber part is in the dark text colour.
- **Reviews in the next 7 days**: seven thin columns on one axis. Tomorrow is violet with its number above it, the rest are neutral.
- Both have a table of the same numbers behind "Show as a table".

### AI notice and error reports

The notice is the last line of every screen, with the wording in `src/locales/`:

> Content is checked by AI against the cited sources, not by a medical professional.

It is plain text, never a banner that can be closed, and "Report an error" sits beside it. A learner can report an error from these places, each named for what it reports:

| Place | Link |
| --- | --- |
| The line at the bottom of every screen | Report an error |
| The muscle card in the atlas and the end of a muscle page | Report an error in this muscle |
| Under a question | Report an error in this question |
| Under a wrong or nearly correct verdict | Was your answer right? Report an error |
| Under a correct verdict and under "No answer" | Report an error |

## Motion

Motion shows what changed. It never decorates.

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | 120ms | Hover and press |
| `--duration-base` | 200ms | A muscle changes state, a panel opens |
| `--duration-slow` | 320ms | The camera moves to a standard view, a pin label is revealed |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Everything |

- Animate only colour, opacity, transform, clip-path and the width of a progress bar.
- When the system asks for reduced motion, all three durations are zero. The camera jumps to its view and a pin appears at once. Nothing is hidden behind an animation.
- The model never turns on its own. A learner turns it, or presses "Reset view".
- Loading shows a progress bar with real numbers ("1.4 of 2.8 MB") and a still outline of the body. Nothing pulses or shimmers.

## States

### Muscle states

Each state differs from every other by something that is not colour.

| State | Fill | Edge | What marks it besides colour | Where it appears |
| --- | --- | --- | --- | --- |
| Rest | Rose | Thin, in the muscle's tone | Nothing | Every muscle that nothing is happening to |
| Dimmed | Pale rose | Weaker | Lower contrast | Around an answer in feedback and on a muscle page |
| Hover or focus | Darker rose | Dark, 2px | The outline | The pointer is over the muscle, or its list row has focus |
| Highlighted | Solid violet | Dark, 1.5px | A pin | The muscle a screen is about |
| Selected | Lilac | Violet, 3px | The thick outline and a hollow pin | A choice in a "find the muscle" task, before it is checked |
| Correct | Solid green | Dark, 1.5px | A check on the pin and the word "Correct" | Feedback |
| Not correct | Vermilion hatching at 45° | Dark vermilion, 2px | The hatching, and a sign or a letter on the pin | The muscle a learner named or chose by mistake |
| Schematic | Rose hatching at 135° | Dashed | The hatching, the dashed edge and the badge | The eight shapes that are not true to form |

How well the states hold apart, as the distance between two colours in OKLab (times 100) for typical vision and three kinds of colour vision deficiency, simulated at full severity:

| Pair | Typical | Protan | Deutan | Tritan |
| --- | --- | --- | --- | --- |
| Highlighted and rest | 37 | 34 | 38 | 34 |
| Correct and rest | 33 | 23 | 30 | 33 |
| Not correct and rest | 18 | 21 | 16 | 18 |
| Selected and rest | 12 | 12 | 12 | 10 |
| Correct and not correct | 28 | 10 | 21 | 32 |
| Correct and highlighted | 23 | 18 | 16 | 11 |

Read the table this way: 15 and more is clearly different, and under 10 is hard to tell. "Selected and rest" and, for protan vision, "correct and not correct" are the weak pairs. That is why selection has a 3px outline, a wrong muscle is hatched, and every verdict is also a sign and a word. `states.html?state=protan`, `deutan` and `tritan` show the result.

In feedback after a miss, the correct muscle keeps the violet fill it had in the question and gets the letter A. The muscle the learner named is hatched and gets the letter B. The correct muscle does not turn green: it stays the same violet thing the learner was just asked about.

### Screen states

| State | Atlas | Question |
| --- | --- | --- |
| Loading | An outline of the body, a card with a progress bar and its numbers. The list and the muscle pages already work. | The same card. The answer field is disabled until the muscle is visible. |
| Nothing found | The list says what was searched and where, and offers "Search all regions" and "Clear the search". | Does not apply |
| Error | A card over the empty stage with what happened, "Try again" and a way to continue without the model. | The same, with "Go on with text questions". Answers already given are kept, and the card says so. |
| No 3D shape yet | The model stays, with one line that says the muscle is not on it. The muscle card explains why and links to all muscles without a shape. | The question becomes a text question, and a card on the stage says why. |
| Empty answer | Does not apply | The field shows "Type an answer or choose 'I don't know'." |
| Nothing due | Does not apply | The session end says "No reviews are due today" and offers new muscles or the atlas. |

A muscle without a shape is never drawn as a guess. It keeps its page, its facts and its place in reviews.

### Keyboard

Every action is a visible control that can be reached with Tab and pressed with Enter or Space. Single keys are an addition, shown as key hints on the controls they trigger. They work only when the focus is not in a text field.

| Key | Where | Action |
| --- | --- | --- |
| Tab, Shift+Tab | Everywhere | Next and previous control. The first Tab on a page shows "Skip to content". |
| `/` | Atlas | Go to the search field |
| Up, Down | Muscle list | Previous and next muscle |
| Enter | Muscle list | Open the muscle |
| Escape | Search field | Clear the search. On a phone, with the field empty, close the list |
| Left, Right, Up, Down | Standard view control | Change the view |
| Enter | Answer field | Check the answer |
| Enter | Feedback | Next question |
| Enter | Session end | Done |

The model is never the only way to do something. Every muscle is in the list, every view has a button, turning and zoom have buttons, and no question needs the learner to turn the model.

Focus order follows reading order: the top bar, the list or the stage controls, then the panel. After "Check", focus moves to "Next" and the verdict is read out. Enter with the focus on no control presses the main action of a feedback or session-end screen.

"Check" is the submit button of the answer form, so Enter in the field works without script. `/`, Up, Down and Escape in the atlas need script. `docs/design/js/keys.js` is the reference for them. `docs/design/capture.mjs` walks the routes of this table in a browser, except the whole Tab order of a page and Escape on the phone list.

### Touch

- On a phone every control and every link that stands on its own is at least 44px high, with 2px or more between targets in a group. A source marker inside a sentence is 24px: see [Shapes](#shapes).
- On a phone the main action is in a dock at the bottom of the screen.
- Navigation is a bar at the bottom with three places: Atlas, Study, Progress. Each has an icon and a word.
- Dragging on the stage turns the model. A page scrolls only when the drag starts outside the stage, so the stage never takes up the whole screen.

### High contrast

In forced-colours mode icons take the text colour, the highlighted and the correct muscle take the system highlight colour, pins and signs get a border, and the open row and the selected view get an outline.

## Do's and Don'ts

Do:

- Use violet only for the muscle in question, the main action, links and focus.
- Give every state a sign, a pattern, an outline or a word as well as a colour.
- Put a pin on any muscle a screen talks about.
- Show the Latin term in serif italic, every time, with `lang="la"`.
- Keep the main action of a step in the same place on every step.
- Write the text in Russian first and check that it fits.
- Say what is missing with a dashed border and plain words: no shape, no source.
- Take every colour, size and duration from `tokens.css`.

Don't:

- Don't put text on the vermilion fill. On the amber fill use only the dark text colour (8.21:1), never the light one (1.98:1).
- Don't show a muscle as the learner's answer unless the learner named it.
- Don't let a label leave the stage. Move it, shorten its leader, or reduce it to its mark.
- Don't use red or pink for anything but tissue.
- Don't turn the model for the learner, and don't ask a question that needs turning.
- Don't draw a muscle that has no shape as if its place were known.
- Don't add shadows, blur, gradients or a second accent colour.
- Don't use a spinner or a shimmer. Show progress with numbers.
- Don't shorten a muscle name with an ellipsis.
- Don't show an anatomy fact without its source.
- Don't make text smaller than 14px.
