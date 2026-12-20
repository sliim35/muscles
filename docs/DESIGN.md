---
name: Muscles
description: One lit body on a warm, near-black stage. Words stand directly on the stage, light does the work of paint, and each screen has one solid button.
colors:
  stage: "#0e0c0b"
  stage-lift: "#181412"
  bone: "#f1ebe1"
  quiet: "#beb5a9"
  faint: "#a0978d"
  red: "#f0603f"
  ink: "#15110f"
  key-on-bone: "#4b423b"
  hair: "rgb(241 235 225 / 0.14)"
  hair-strong: "rgb(241 235 225 / 0.36)"
  line-field: "rgb(241 235 225 / 0.46)"
  selection: "#7d2616"
  pool: "#ffd0a8"
  model-muscle: "#45342d"
  model-tendon: "#7c7168"
  model-dim: "#181412"
  model-dim-tendon: "#262020"
  model-bone: "#2e2926"
  model-context: "#1f1c1a"
  model-chosen: "#e2472c"
  model-chosen-tendon: "#f8ecd8"
  model-outline: "#ff6b52"
typography:
  display:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.25rem, min(2.2rem + 3.9vw, 11.4vh), 6rem)"
    fontWeight: 300
    lineHeight: 0.98
    letterSpacing: "-0.038em"
  display-2:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, min(1.6rem + 2.9vw, 8.6vh), 4.5rem)"
    fontWeight: 300
    lineHeight: 1.02
    letterSpacing: "-0.034em"
  latin:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(1.375rem, 1rem + 0.75vw, 1.875rem)"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0em"
  lead:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 0.95rem + 0.32vw, 1.3125rem)"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "-0.008em"
  value:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.25rem, 1.05rem + 0.5vw, 1.625rem)"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    letterSpacing: "-0.005em"
  label:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.45
rounded:
  pill: "999px"
  list: "16px"
  card: "12px"
  item: "10px"
  key: "6px"
  focus: "4px"
framing:
  muscle: "0.44 of the stage height"
  rest: "0.82 of the stage height"
  compared: "0.27 of the stage height"
  down: "39px under the middle of the stage"
spacing:
  head: "78px"
  pad: "clamp(20px, 5.3vw, 112px)"
  pad-r: "clamp(20px, 2.8vw, 56px)"
  column: "min(40vw, 620px)"
  gap-actions: "12px"
  row: "clamp(6px, 1.05vh, 12px)"
components:
  button-solid:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "56px"
    padding: "0 26px"
  button-solid-hover:
    backgroundColor: "#fffaf2"
  button-line:
    textColor: "{colors.bone}"
    rounded: "{rounded.pill}"
    height: "56px"
    padding: "0 26px"
  button-small:
    textColor: "{colors.bone}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 18px"
  search:
    backgroundColor: "rgb(241 235 225 / 0.05)"
    textColor: "{colors.bone}"
    rounded: "{rounded.pill}"
    height: "46px"
    width: "clamp(340px, 29vw, 430px)"
  results:
    backgroundColor: "{colors.stage-lift}"
    rounded: "{rounded.list}"
    padding: "6px"
  pin-card:
    backgroundColor: "{colors.stage-lift}"
    textColor: "{colors.bone}"
    rounded: "{rounded.card}"
    padding: "10px 14px 11px"
    width: "fit-content(15rem)"
  pin-line:
    width: "clamp(40px, 9cqw, 150px)"
  answer-line:
    borderColor: "{colors.line-field}"
    height: "64px"
  view-controls:
    textColor: "{colors.quiet}"
    width: "190px"
---

# Design System: Muscles

This file is the one reference for every screen. The working example is `docs/design/stage/` (open `index.html`). The live Atlas screen is `src/components/viewer/` on the branch `issue-7-viewer`, which is not merged into this branch yet: `stage.ts`, `framing.ts`, `tests/atlas.spec.ts` and `public/fonts/` below are files of that branch, read at commit `3e3c17b1`. Where the example and the live screen differ, this file says which is right.

**Approved by the owner:** the design language as it stands on the Atlas screen (stage, light, type, colour, header, title stack, fact rows, buttons), with two corrections that are now rules: view controls align at their start, and the label beside a muscle is a solid card. The owner also chose the logo: “m.” with a lit full stop (`docs/design/logo/`). **Only proposed, not yet seen by the owner:** the Today screen, the question, the five kinds of feedback with two muscles compared, the end of a session, the whole-body resting view, the "Brighter" switch, and the loading, error and empty states.

**Sizes.** The owner has postponed phones: they are not dropped, and nobody designs or tests for them now. Supported are windows from 1024 px wide. The sizes that are opened and checked: 1024x768, 1180x820 and 1366x1024 (tablets held sideways: touch, no hover), 1024x768, 1280x720 and 1366x650 with a mouse, 1440x900 and 1920x1080. Under 960 px the page falls back to the stage on top and the text under it; this serves a desktop zoomed to 200% and must stay usable.

## Overview

**Creative North Star: "The stage".** A body of warm stone stands on a near-black stage, as in a museum at night. One muscle is alive: it is lit, red, with a pale tendon. Everything else steps back. The name of that muscle is the largest thing on the screen and stands directly on the stage, with no panel under it.

The signature is a hairline that starts in a dot on the muscle and ends at its name: the pin. The same ring, line and dot mark the way back and the place in a session, because a muscle also has a start and an end.

**Key Characteristics:**
- The model is the picture. At rest it fills 82% of the stage height; a chosen muscle fills 44% of it ("Framing").
- Light, not paint: the chosen muscle keeps its shading and the others are dimmed, never coloured over.
- Words on the stage. Hardly any boxes: hairlines between rows, one solid button, one solid card for the pin.
- Dark only. A bright room is answered by more light on the stage and stronger secondary text, not by a light theme.

## Colors

Warm near-black, bone white and one red. The ratios below are computed against `stage`. On rendered screens every text must reach 4.5:1 against the pixels really behind it; the capture command of the prototype measures this and prints the lowest value it found.

### Primary
- **Bone** (`#f1ebe1`, 16.5:1): all main text, the solid button, the pin, the focus ring.
- **Living red** (`#f0603f`, 6.0:1): rare. One word of a headline, the dot of the progress line, the caret. Never for an error or a wrong answer.

### Neutral
- **Stage** (`#0e0c0b`): the page. **Stage lift** (`#181412`): the only raised surfaces, which are the search results and the pin card.
- **Quiet** (`#beb5a9`, 9.6:1): secondary text and labels. **Faint** (`#a0978d`, 6.8:1): key hints, tags, the hint line. Nothing paler carries text.
- **Hair** `rgb(241 235 225 / 0.14)` for dividers and the edge of the search field, **hair strong** `rgb(241 235 225 / 0.36)` for the outlined button, which also has its words. **Line field** `rgb(241 235 225 / 0.46)` for the line of the answer field: this line is the only thing that shows where to write, so it must reach 3:1 against the stage, and hair strong does not (2.95:1 computed; line field measures 4.1:1 on the screenshot).
- **Ink** (`#15110f`, 15.8:1 on bone): text on the solid button; key hints on it use `#4b423b` (8.3:1).
- **Pool** (`#ffd0a8` at 5 to 13%): the glow behind the model, as radial gradients only.

### Named Rules
**The One Red Rule.** Red on the model means "this muscle". It is never the only sign: see "Chosen without colour". A wrong answer is said in words with a cross in a ring, and the muscle that was named by mistake is lit in bone white, never in red. Each kind of feedback has its own sign and its own words ("Feedback").

## Typography

**Display and text:** Onest, variable, weights 100 to 900, with Cyrillic, extended Cyrillic and Latin (SIL Open Font License 1.1). **Latin terms only:** Source Serif 4 Italic, variable, Latin subset (SIL OFL 1.1). Both are self-hosted as WOFF2: in `docs/design/stage/fonts/` for the prototype, with the licence texts, and in `public/fonts/` on the viewer branch. No other family.

### Hierarchy
- **Display** (300, 52 to 96 px, 0.98, -0.038em): the name of the open muscle, or the headline of a screen. Names of 25 to 36 characters are set at 78% and longer ones at 60% (line height 1.04, -0.03em). In feedback the name is set at 78% of that again (70% in a window under 820 px high, 60% under 700 px), because it shares the column with the verdict. In a window under 700 px high the display size is capped at 9.5vh instead of 11.4vh. `text-wrap: balance`.
- **Display 2** (300, 40 to 72 px): a question, and the headline at the end of a session.
- **Latin** (Source Serif italic 400, 22 to 30 px; 19 px in a row, 16 px in the pin card): always italic, always marked `lang="la"`, never letter-spaced.
- **Lead** (400, 17 to 21 px, 1.45), **Value** (400, 20 to 26 px), **Body** (400, 16 px, 1.5).
- **Control** (500, 15 px): view controls, small buttons. **Button** (500, 16 px, -0.012em).
- **Label** (500, 14 px): row labels, notes, key hints. The language switch and the "EN" tag add +0.08em.

### Named Rules
**The Three Names Rule.** A muscle is always shown as: its name in the page language (display), the Latin name in serif italic, then the other language in quiet text behind a faint tag (EN or RU).
**The Whole Word Rule.** A name breaks at a space or after a hyphen that it already has, and nowhere else. No hyphen is added, and no word is cut. If the longest part between two such places does not fit the column, the whole title is set smaller until it does (`fit()` in `stage.js`; the live viewer measures the same parts in `Viewer.tsx`). The longest such part in the records is "sternocleidomastoideus" (22 letters, `ta2-2156`), and in Russian «перстнечерпаловидная» (20 letters, `ta2-2196`). The longest word, «Грудино-ключично-сосцевидная» (28 characters, `ta2-2156`), may break after either of its hyphens. The rule holds for a title and for a name in a card. The capture command reads the drawn lines of every name of the records in both languages, as a title and in the three kinds of card.
**The Records Rule.** Every name on a screen comes from `src/data/muscles.json`. The prototype reads `names.js`, which `make-names.mjs` writes from the records, and the capture command fails if the two differ. An older Latin form that Russian courses print is shown under the Latin name behind the word «также» / "also".
**The Floor Rule.** No text under 14 px. Body text stays under 75 characters a line.

## Layout

One continuous stage: the canvas is fixed behind everything (`inset: 0`), the header has no bar and no background, and the text column stands on the left over the dark side of the stage.

- **Header:** 78 px high, padding `pad` left and `pad-r` right. Brand, main navigation as plain words (the current one underlined, offset 0.5em), then on the right the search and the language switch.
- **Text column:** `min(40vw, 620px)` wide, starts at `pad`. It holds the screen and, at its foot, the notices. From 900 px of height the five screens fit the window in both languages. In a lower window the page of a muscle, the feedback and the end of a session may be longer, as a rarer state may be anywhere: then the page scrolls, the stage stays, the solid button is still on the first screen, and the notices stay at the foot of the window on a solid ground that fades out to the right.
- **The free area** is what the column and the view controls leave of the stage: from `pad + min(40vw, 620px)` to `width - pad-r - 190px - 20px`, and never narrower than 240 px. The model is framed in it ("Framing"). The stage is shaded from the left edge, solid over the column and clear at 45% of the free area, so text never lies on lit tissue.
- **View controls:** fixed at the bottom right, 190 px wide, `pad-r` from the edge.
- **From 1024 to 1920** nothing is rearranged: type and padding scale by the clamps above, and the column gets 40% of the width until it reaches 620 px. The search is `clamp(340px, 29vw, 430px)` wide; under 1440 px it uses its short placeholder. A window under 820 px high tightens the row padding to 6 px and the gaps to 18 px (14 px in feedback), and drops the hint about turning when a note about a hidden muscle needs its place. Under 760 px high the hint is always dropped.
- **Where the name card stands.** The rule is the result: the card keeps 12 px from the text column, the view controls, the header, the window edge and any other card, it never lies over words, and it stays joined to its dot by its line. The live screen reaches this for every muscle (right of the dot, else left, else a line shortened to 24 px, else lifted clear of the controls), and its way is the reference for the app. The prototype reaches it in a simpler way for its one muscle: right of the dot; if the view controls are in the way, higher on its line by no more than half its height less 12 px; else left of the dot; and if the column leaves no room there, above the dot on a line that goes straight up and is at least 40 px long, as the cards of a comparison do. The capture command measures the 12 px to the text column, the view controls and the window edge for every card of a pin. The two cards of a comparison stand over their lines. The first keeps 24 px from the text column where the stage has the room, and never less than 12 px; if the two would touch, the second gives way to the right and then the first to the left, until 12 px lie between them.
- **Touch** (`pointer: coarse`): every target is at least 44 px wide and 44 px high, the links in the notices too; key hints are hidden, and nothing depends on hover.

## Elevation & Depth

Flat. Depth comes from light on the model and from the glow, not from layers. There are two raised surfaces only, both solid `stage-lift` with a 1 px hair edge: the search results and the pin card. The pin card alone has a shadow, `0 10px 28px rgb(0 0 0 / 0.45)`, because it lies over lit tissue. No glass, no blur, no gradients on text.

## Shapes

Pills for everything pressed (`999px`), 16 px for the results list, 12 px for the pin card, 10 px for a result, 6 px for a key hint. Rows are divided by 1 px hairlines, never boxed. Rings and dots are 9 to 11 px circles with a 1.5 px line. Icons are drawn for this product as 20 px outlines with a 1.5 px round stroke.

## The stage in three.js

These are the values of the live Atlas screen (`src/components/viewer/stage.ts`), which the owner approved. The stills in `docs/design/stage/img/` were rendered in Blender to design screens that are not live yet; where a still and the live stage differ, **the live stage is right** and the still shows intent.

- **Output:** AgX tone mapping, exposure 0.95, antialiasing, pixel ratio capped at 2 (1.5 on small screens). No post-processing.
- **Camera:** perspective, field of view 30 degrees. Orbit with damping 0.09, no panning. The learner's own zoom goes from 0.12 m to 4 m. Automatic framing stops earlier, at 0.7 m ("Framing").
- **Lights**, all in a rig that turns with the camera, so the model is lit the same from every side:

| Light | Colour | Strength | Position in the rig | Notes |
| --- | --- | --- | --- | --- |
| Sky and ground | `#f4eee6` / `#2b1f18` | 0.22 | hemisphere | no flat grey shadows |
| Key | `#fff3e6` | 2.5 | (-0.9, 1.1, 1.6) | the only shadow: 2048 px map, soft |
| Rim | `#ff9a45` | 4.2 | (1.3, 0.7, -1.6) | the warm edge that parts the model from the stage |
| Fill | `#e9eef5` | 0.55 | (0.9, 0.1, 1.3) | cool and weak |

- **Reflections:** no image file. A room of four long light panels on black is drawn once and turned into the environment map: a softbox above and in front (8 x 2.2, white, strength 7), a tall strip front left (1.6 x 7, strength 4), a warm strip behind right (1.2 x 7, colour 6 / 2.9 / 1.1) and a dim warm floor (10 x 1.5). It turns with the camera.
- **Materials** (standard, metalness 0; a tendon is the second colour of the same material):

| Part | Colour, tendon | Roughness | Reflection strength |
| --- | --- | --- | --- |
| Muscle at rest | `#45342d`, `#7c7168` | 0.62 | 0.45 |
| Muscle that steps back | `#181412`, `#262020` | 0.70 | 0.30 |
| Chosen muscle | `#e2472c`, `#f8ecd8` | 0.42 | 0.70 |
| Bone | `#2e2926` | 0.60 | 0.40 |
| Bones of the trunk, for orientation | `#1f1c1a` | 0.75 | 0.20 |

- **Self-light.** The chosen muscle also gives off its own colour at 0.45 (emissive), so it stays red and bright on its shadow side.
- **Others step back** when a muscle is chosen: they change to the dimmed material. They stay readable in shape; they are never hidden or made transparent by the choice itself.
- **Chosen without colour.** Three signs besides red: (1) the muscle is at least 3:1 brighter than the tissue beside it, measured on rendered pixels by mean luminance, also as seen with protanopia and deuteranopia (the app's test "chosen without colour" in `tests/atlas.spec.ts` measures the live canvas and must pass after any change of light or colour; the design stills were measured once by hand, and no command repeats that); (2) a pale outline 1.3 px wide, `#ff6b52`, around its silhouette; (3) the pin and its card.
- **A region at rest** (today: the left shoulder and arm with ribs and spine) stands alone as a specimen with the glow behind it, no floor and no reflection. The way back from a muscle is called «Весь регион» / "Whole region", and the screen says in words that only this region is ready.
- **Proposed for the whole body:** the same, with a pool of light and a faint reflection under the feet. The camera looks from 24 degrees to the model's left and 3 degrees above, which keeps the face calm.
- **Proposed refinement of the chosen muscle** (in the stills, not live): a fine bump along the fibres and a self-light of a quarter of its colour, so that the shadow side stays red and the form reads as tissue, not plastic.

## Framing

One rule says where the model stands and how large it is. It is the rule that the live viewer has built (`freeArea` and `layout` in `src/components/viewer/Viewer.tsx`, `fitDistance` in `framing.ts` and `MIN_CLOSE` in `stage.ts`, read on the branch `issue-7-viewer` at commit `3e3c17b1`), and the prototype follows it with the same numbers.

- **The base is the height of the stage,** which is the height of the window: the canvas lies behind the header too. Sizes are not shares of the free height or of the width.
- **Size.** The longer side of a chosen muscle is 44% of the stage height. The longer side of what stands at rest (a region, or the whole body) is 82%. The size is that of the whole muscle, also where other tissue covers a part of it.
- **Width cap.** A chosen muscle is never wider than 50% of the free area, and the model at rest never wider than 85%. In a narrow free area the cap decides and the height share is smaller.
- **Place.** The middle of the subject stands in the middle of the free area, and 39 px under the middle of the stage, which is half the header.
- **Comparison.** Two limbs stand side by side. They have one scale and one framing, and the asked muscle sets both, so that the learner compares size and place and not two enlargements.
  - *Scale.* The longer side of the asked muscle is 27% of the stage height. Under 1280 px of width it is 20%; otherwise, in a window taller than 3:2 (the width under 1.5 times the height), it is 22%. The first of these that applies wins.
  - *Frame.* In the first limb the middle of the asked muscle stands at 37% of the free area. In the second limb the same point of the limb stands at 85%. Both are 39 px under the middle of the stage.
  - *What follows for the second muscle.* It is not fitted. It is as large as it is beside the asked muscle, and it stands where it lies in its limb, not at 85%. In the stills the brachialis measures 0.73 of the longest side of the biceps in the front view, so it has 14.6% to 19.7% of the stage height there.
  - *Clear of the controls.* At every supported size the second muscle, its dot and its line keep 12 px from the view controls and stay out of the dark under them. In a comparison that dark is a band that begins 40 px to the left of the controls, with a soft edge there and at its top; elsewhere it is an ellipse that reaches 110 px to the left.
  - This is designed here for one pair of muscles of one limb. The live viewer has no comparison yet, and a second muscle of another limb, or one that falls outside the picture at this scale, is not designed.
- **Closest.** Automatic framing brings the camera no closer than 0.7 m, so a very small muscle is shown smaller than 44%. The learner's own zoom goes closer, to 0.12 m.
- **Exceptions.** None for the whole body: it is centred as a region is, with no floor line to stand on. Under 960 px wide the stage is a band above the text, and the shares are of the height of that band: 50% for a chosen muscle and 90% for the model at rest (the live values), and 27% for the asked muscle of a comparison. This serves 200% zoom only. There the capture command measures the muscle itself against the band, from the measurements of the still, and counts its pixels on the screenshot.

The capture command measures the prototype against this rule at every size. Where the pictures differ from the live screen, and why:

- **Meant, and the live screen should follow:** a muscle that cannot be seen from a side gets no pin and no card, and a line in words (live shows a hollow dot with the card and no words); a muscle that is hardly visible gets a line in words; the notices stay on the screen at every supported size and in every state.
- **Only a limit of the prototype:** the pictures are 2D moves over stills, so the perspective does not change with the camera, and the whole muscle is measured from the side that shows most of it, where the live viewer fits it again from each side; the materials are the Blender ones; the pin waits for the camera; the name card is placed in a simpler way ("Where the name card stands"); and the whole body is shown, which the app does not have yet.

## Motion

- **Camera:** the most important motion. In three.js every value eases by frame-rate independent exponential damping (`MathUtils.damp`, lambda 7, frame step capped at 0.1 s): fast at first, settled in about 0.6 s. It can be interrupted at any moment: a drag takes over at once. In CSS the same move is 760 ms with `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Light and materials:** 420 ms ease-out; in three.js a muscle that is hidden or shown fades by damping, lambda 14. **Interface states:** 180 ms. **A new block of text:** opacity over 420 ms and a rise of 12 px over 520 ms. **The pin:** fades in over 160 ms, linear, and follows the muscle while the camera moves. In the prototype it cannot follow a 2D move, so there it waits 380 ms and appears when the camera has nearly arrived.
- **Loading:** the dark stage and the glow first, then the canvas fades in over 760 ms once shaders are compiled. Frames are drawn only while something moves.
- **Reduced motion:** every duration becomes zero and the camera jumps to its goal. Zero, and not a very short time such as 0.01 ms: any time at all turns every change of a style into a transition that waits for the next frame, and a title is then measured at its old size.
- Never: idle rotation, intro sequences, smooth-scroll libraries, scroll-driven camera, custom cursors.

## Components

- **Brand (owner's choice).** The mark is “m.”, as anatomists write it before the Latin name of a muscle: a heavy bone m and a red full stop. Beside it stands the name, 19 px, weight 500. The mark stands on the baseline of the name and is as high as its capitals (0.731 em with its round overshoot); the gap is 0.53 em, about twice a word space, so the two do not read as one line of text. The tab icon is a separate drawing on the 16 px grid. Files, sizes, colours and what not to do: `docs/design/logo/README.md`.
- **Search:** one field for all muscles, a 46 px pill with a hair edge and a 5% bone fill; a magnifier at the start, the key hint `/` at the end. With more than one region, a region select sits inside the pill behind a hair divider. Focus: bone edge, `stage-lift` fill. **Results:** a `stage-lift` list, 16 px radius, 6 px padding; each result has the name over the Latin name in quiet serif italic; the active one has an 8% bone fill and a 1 px hair-strong outline. The list ends 12 px above the lower edge of the window and scrolls inside itself, and the active row is always in sight. From the field `ArrowDown` goes to the first row and `ArrowUp` to the last. A list that is built again has no active row. A muscle without a 3D shape says so in the list. "Nothing found" is a quiet line in the same list. A closed list holds no results: nothing can be chosen from a list that is not shown. Choosing a result opens that muscle and no other. With one region ready there is no region select, the placeholder counts the muscles of that region, and the search stays in it.
- **Title stack:** the way back or the place in the session (label size, 44 px high), then the three names. The way back is ring, line, words and the key hint `Esc`.
- **Buttons:** one **solid** button a screen: 56 px pill, bone, ink text, key hint inside. **Line** button: the same pill with a hair-strong edge, edge turns bone on hover. **Round:** 56 px circle for "previous"; with its key hint it becomes a short pill. "Next muscle" and "previous" show the key hints `N` and `P`. **Small:** 44 px, 15 px text, for tools that act on the model ("Hide this muscle", "Only this muscle"); pressed is a bone edge. Pressed in: scale 0.985.
- **Fact rows:** a definition list. Each row: label column 9.6rem in quiet label type, then the fact in body type; a hairline above each row and under the last. A fact that is not checked yet is marked as a sample in words.
- **Answer line:** a single line to write on, 64 px high, type 24 to 34 px weight 300, a `line-field` line under it that turns bone and 2 px on focus. At most 200 characters. An empty answer is not sent: a line under the field says «Напишите название или нажмите «Не помню».» / "Write a name, or press “I don't remember”." in the page language, also after the language is changed, and it goes when the learner writes.
- **Feedback.** Five kinds, each with a sign in a ring and words, never colour alone. The asked muscle keeps the title in every kind.

| Kind | Sign | Words | Under it |
| --- | --- | --- | --- |
| Correct | tick on a filled bone disc | «Верно.» | nothing more |
| Nearly correct | wave | «Почти.» and the learner's answer | why it is not enough: the word belongs to several muscles |
| Another muscle | cross | «Не то.» | the row «Вы назвали» with the three names of that muscle, and both muscles on the stage |
| A name that several muscles share | cross | «Не то.» and the learner's answer | «Так называется не одна мышца, а 2. Какую из них вы имели в виду, мы не знаем, поэтому не показываем ни одну.» No row «Вы назвали», no comparison: the asked muscle alone |
| Unknown input | question mark | «Такого названия мы не нашли.» and the learner's answer | that it counts as wrong, and the way to report a name the checker should know |
| Skipped | dash | «Запомним.» | nothing more |

  The learner's answer is quoted where the screen shows nothing else of it (nearly correct, unknown input): in bone inside quiet text, wrapping anywhere inside the column, and stopping after three lines. Two muscles are compared only when the checker names one other muscle and that muscle has a 3D shape; without a shape the row says so and the stage shows the asked muscle alone. An answer that names a muscle of another region than the one being learned is kept: the row shows its three names and the line «Эта мышца из другой области.» / "This muscle belongs to another region.", and nothing is compared. A reload shows the same. An ID that the records do not have is never shown as another muscle: such an answer is unknown input. The last line says when the muscle returns, and it promises only what is true ("End of a session").
- **End of a session.** A display-2 headline, the count of answers as four pairs with the signs of feedback, one solid button («Посмотреть ошибки») and a line button («Готово»), and under them «Стоит повторить» with links to the missed muscles in the Atlas and «Ближайшие повторения» as a row of the next seven days. The buttons stand before the lists, so that a long list never pushes them off the first screen. A session that was left early says how many questions were answered and offers «Продолжить занятие» as its solid button. The model stands at rest.
  - **"End".** An answer that is graded counts, also when "End" is pressed on its feedback, and «Продолжить занятие» opens the next question that has no answer. A question that is open and not answered does not count. After the last question nothing is left to go on with: "End" leads to the corrections, or to the finished screen when the day has no attempt left.
  - **Corrections.** After the last question the misses of the day come again, in the order they were made. The place in the session then reads «Исправление ошибок: осталось N» / "Corrections: N left". A right or nearly right answer takes the muscle off the list, and a miss puts it at the back. The day has 12 such attempts (`correctionCap` in `docs/specs/11-review-schedule.md`). When they are used up, or the list is empty, the finished screen follows. If misses are left without a correction it says «Без исправления остались мышцы: N. Они вернутся не раньше завтра.»
  - **The promise in the last line of feedback.** «Спросим ещё раз в конце занятия.» is said after a miss only when the attempts of the day reach this muscle behind the misses that wait before it. After a missed correction the line is «Спросим ещё раз в конце исправлений.», on the same condition. Otherwise it is «На сегодня исправления закончились: их 12 в день. Мышца вернётся не раньше завтра.» After a right correction: «Исправлено. Мышца вернётся не раньше завтра.»
- **Pin and card (owner's rule).** A bone dot, 11 px with a 2 px stage ring, sits on the muscle. A hairline (1 px, bone at 62%) joins it to a solid card: `stage-lift`, 1 px edge `rgb(241 235 225 / 0.16)`, radius 12 px, padding 10/14/11 px. The width limit is the measure of the text: up to 15rem (13rem for the cards of a comparison under 1280 px wide). The padding and the edge come on top, so the card is at most 270 px wide on the outside (238 px). It is never narrower than the longest part of its name, so no word in a card is broken ("The Whole Word Rule"). The line is 40 to 150 px long beside the dot (`clamp(40px, 9cqw, 150px)`), and at least 40 px when the card stands above the dot. Two cases are outside these numbers: the live screen may shorten the line to 24 px when neither side has room, and in a comparison the line runs straight up from the dot to the card under the header and is as long as that way. In the card: the name in the page language (15 px, 500), and under it the short Latin name, "m. biceps brachii" (serif italic 16 px, quiet); "m." keeps to the word after it. Where the card stands: "Layout". In a question the card is replaced by a ring with a question mark, so the answer is not given away.
- **Hidden and hardly visible.** Whether a muscle can be seen is decided from the picture on the screen: the lit pixels from this side against the side that shows most. Under 4% it is hidden: no pin and no card point at it, and a line above the view controls says «С этой стороны мышца не видна.» Under 40% it is hardly visible: the pin and card stay, and the line says «С этой стороны мышца почти не видна.» In a comparison each limb is judged by itself, and the words stand in its own card. Whether the model has arrived is another matter: while it loads, or after it has failed, the note about the model and the line about the muscle are both shown.
- **View controls (owner's rule).** Groups of controls align at their start. The circles of the four views, the divider, the plain actions under it and the hint share one left edge; the words of the views start on the next edge, 10 px after the circle; the key hints 1 to 4 and R stand in their own column at the right. Rows are 38 px high (44 px on touch). The chosen view has a filled bone circle and bone text. They are native radio buttons: arrows move inside the group.
- **Hint:** one faint line under the controls that says how to turn the model: «Тяните, чтобы вращать. Колесо или щипок — масштаб.» It makes no claim about what can be seen.
- **Notices:** in quiet label type at the foot of the column: that AI and not a medical professional checked the content, the link to report an error, and the model credit as a link (Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed). From 1024 px wide all three are whole on the screen without scrolling, in every state: the foot holds to the bottom of the window. A note on the stage (loading, error) is body type above the view controls, with a line button when there is something to do. The stage is darkened under the note as it is under the view controls, because the body can stand behind it, as in a question from the back.
- **No 3D shape.** The page of such a muscle is as any other, with a sentence that it is learned by text for now. Nothing on the stage is lit and no pin is shown: a pin would point at a muscle that is not there.
- **Keys:** `/` search, `1` to `4` views, `R` reset, `Esc` back to the region, `N` and `P` for the next and previous muscle, `T` test, `Enter` for the solid button. Every key has a visible control that does the same. The arrow keys are not used for the next muscle, because they already move inside the view buttons and the search list. With touch no key hint is shown.

## Do's and Don'ts

### Do:
- **Do** let the model be the largest thing: at rest 82% of the stage height, a chosen muscle 44%.
- **Do** put words directly on the stage and divide with hairlines.
- **Do** keep one solid button a screen, and make it the step that teaches: "Test yourself", "Answer", "Next".
- **Do** align every group of controls at its start, with keys in their own column.
- **Do** keep the pin card solid, with the page-language name over the short Latin name.
- **Do** say every state in words as well: chosen, hidden from this side, hardly visible, nearly correct, wrong, unknown, loading.
- **Do** take every name from the records, and show a long name whole.
- **Do** keep a visible focus ring: 2 px bone, 3 px offset.

### Don't:
- **Don't** frame the screen like an admin panel: no top bar, side bar, cards around text, or tab bars. The earlier designs failed on this.
- **Don't** paint a muscle flat or hide its shading: the learner must still read its form.
- **Don't** use red for errors, or let colour be the only sign of anything.
- **Don't** point a pin at a muscle that cannot be seen, or put a name on a picture of another muscle, even as a sample.
- **Don't** put glass, blur or translucent panels over the model: tissue moves behind them and text loses contrast.
- **Don't** hide the main navigation on desktop, hijack scrolling, spin the model by itself, play an intro, or replace the cursor: each one takes time or control from a learner who has twenty minutes.
- **Don't** set text paler than `faint` or smaller than 14 px.
- **Don't** right-align a group of controls: the circles then form a ragged edge.
- **Don't** write an anatomy fact without a source that someone opened; a placeholder says that it is one.
