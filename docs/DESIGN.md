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
    width: "clamp(300px, 29vw, 430px)"
  results:
    backgroundColor: "{colors.stage-lift}"
    rounded: "{rounded.list}"
    padding: "6px"
  pin-card:
    backgroundColor: "{colors.stage-lift}"
    textColor: "{colors.bone}"
    rounded: "{rounded.card}"
    padding: "10px 14px 11px"
  view-controls:
    textColor: "{colors.quiet}"
    width: "190px"
---

# Design System: Muscles

This file is the one reference for every screen. The working example is `docs/design/stage/` (open `index.html`); the live Atlas screen is `src/components/viewer/`. Where they differ, this file says which is right.

**Approved by the owner:** the design language as it stands on the Atlas screen (stage, light, type, colour, header, title stack, fact rows, buttons), with two corrections that are now rules: view controls align at their start, and the label beside a muscle is a solid card. The owner also chose the logo: “m.” with a lit full stop (`docs/design/logo/`). **Only proposed, not yet seen by the owner:** the Today screen, the question, the answer with two muscles compared, the whole-body resting view, the "Brighter" switch, and the loading, error and empty states.

**Sizes.** The owner has postponed phones: they are not dropped, and nobody designs or tests for them now. Supported are windows from 1024 px wide: 1024x768, 1180x820 and 1366x1024 (tablets held sideways: touch, no hover), 1440x900 and 1920x1080. Under 960 px the page falls back to the stage on top and the text under it; this serves a desktop zoomed to 200% and must stay usable.

## Overview

**Creative North Star: "The stage".** A body of warm stone stands on a near-black stage, as in a museum at night. One muscle is alive: it is lit, red, with a pale tendon. Everything else steps back. The name of that muscle is the largest thing on the screen and stands directly on the stage, with no panel under it.

The signature is a hairline that starts in a dot on the muscle and ends at its name: the pin. The same ring, line and dot mark the way back and the place in a session, because a muscle also has a start and an end.

**Key Characteristics:**
- The model is the picture. At rest it fills most of the free height; a chosen muscle fills 44% of it.
- Light, not paint: the chosen muscle keeps its shading and the others are dimmed, never coloured over.
- Words on the stage. Hardly any boxes: hairlines between rows, one solid button, one solid card for the pin.
- Dark only. A bright room is answered by more light on the stage and stronger secondary text, not by a light theme.

## Colors

Warm near-black, bone white and one red. All text meets AA; ratios are measured against `stage`, and on rendered screens the lowest found was 5.9:1.

### Primary
- **Bone** (`#f1ebe1`, 16.5:1): all main text, the solid button, the pin, the focus ring.
- **Living red** (`#f0603f`, 6.0:1): rare. One word of a headline, the dot of the progress line, the caret. Never for an error or a wrong answer.

### Neutral
- **Stage** (`#0e0c0b`): the page. **Stage lift** (`#181412`): the only raised surfaces, which are the search results and the pin card.
- **Quiet** (`#beb5a9`, 9.6:1): secondary text and labels. **Faint** (`#a0978d`, 6.8:1): key hints, tags, the hint line. Nothing paler carries text.
- **Hair** `rgb(241 235 225 / 0.14)` for dividers and field edges, **hair strong** `rgb(241 235 225 / 0.36)` for the outlined button and the answer line.
- **Ink** (`#15110f`, 15.8:1 on bone): text on the solid button; key hints on it use `#4b423b` (8.3:1).
- **Pool** (`#ffd0a8` at 5 to 13%): the glow behind the model, as radial gradients only.

### Named Rules
**The One Red Rule.** Red on the model means "this muscle". It is never the only sign: see "Chosen without colour". A wrong answer is said in words with a cross in a ring, and the muscle that was named by mistake is lit in bone white, never in red.

## Typography

**Display and text:** Onest, variable, weights 100 to 900, with Cyrillic, extended Cyrillic and Latin (SIL Open Font License 1.1). **Latin terms only:** Source Serif 4 Italic, variable, Latin subset (SIL OFL 1.1). Both are self-hosted as WOFF2 in `public/fonts/`; the licence texts are in `docs/design/stage/fonts/`. No other family.

### Hierarchy
- **Display** (300, 52 to 96 px, 0.98, -0.038em): the name of the open muscle, or the headline of a screen. Names of 25 to 36 characters are set at 78% and longer ones at 60% (line height 1.04, -0.03em). `text-wrap: balance`.
- **Display 2** (300, 40 to 72 px): a question.
- **Latin** (Source Serif italic 400, 22 to 30 px; 19 px in a row, 16 px in the pin card): always italic, always marked `lang="la"`, never letter-spaced.
- **Lead** (400, 17 to 21 px, 1.45), **Value** (400, 20 to 26 px), **Body** (400, 16 px, 1.5).
- **Control** (500, 15 px): view controls, small buttons. **Button** (500, 16 px, -0.012em).
- **Label** (500, 14 px): row labels, notes, key hints. The language switch and the "EN" tag add +0.08em.

### Named Rules
**The Three Names Rule.** A muscle is always shown as: its name in the page language (display), the Latin name in serif italic, then the other language in quiet text behind a faint tag (EN or RU).
**The Floor Rule.** No text under 14 px. Body text stays under 75 characters a line.

## Layout

One continuous stage: the canvas is fixed behind everything (`inset: 0`), the header has no bar and no background, and the text column stands on the left over the dark side of the stage.

- **Header:** 78 px high, padding `pad` left and `pad-r` right. Brand, main navigation as plain words (the current one underlined, offset 0.5em), then on the right the search and the language switch.
- **Text column:** `min(40vw, 620px)` wide, starts at `pad`, vertically centred in the space under the header. If it is taller than the window, the page scrolls and the stage stays.
- **The model** stands at 68% of the width (65% for a single region). A chosen muscle comes to rest at 68% of the width and 50% of the free height. The left 34% of the stage is shaded with a solid gradient that ends at 56%, so text never lies on lit tissue.
- **View controls:** fixed at the bottom right, 190 px wide, `pad-r` from the edge.
- **From 1024 to 1920** nothing is rearranged: type and padding scale by the clamps above, the search narrows to 340 px and uses its short placeholder under 1440 px, and the column gets 40% of the width until it reaches 620 px. A short window (under 820 px high) tightens the row padding to 6 px and the gaps to 18 px.
- **Tight windows.** The name card never lies over words or controls. The pin stands on the upper part of the muscle (28% of its height from the top), and in a window under 820 px high the card rides above its line. Under 760 px high the hint line is dropped. Under 1280 px wide, and in windows taller than 3:2, the two limbs of a comparison stand smaller and closer, and their cards move apart. A note about the model (loading, failed) stands above the view controls, on their left edge.
- **Touch** (`pointer: coarse`): every target is at least 44 px, key hints are hidden, and nothing depends on hover.

## Elevation & Depth

Flat. Depth comes from light on the model and from the glow, not from layers. There are two raised surfaces only, both solid `stage-lift` with a 1 px hair edge: the search results and the pin card. The pin card alone has a shadow, `0 10px 28px rgb(0 0 0 / 0.45)`, because it lies over lit tissue. No glass, no blur, no gradients on text.

## Shapes

Pills for everything pressed (`999px`), 16 px for the results list, 12 px for the pin card, 10 px for a result, 6 px for a key hint. Rows are divided by 1 px hairlines, never boxed. Rings and dots are 9 to 11 px circles with a 1.5 px line. Icons are drawn for this product as 20 px outlines with a 1.5 px round stroke.

## The stage in three.js

These are the values of the live Atlas screen (`src/components/viewer/stage.ts`), which the owner approved. The stills in `docs/design/stage/img/` were rendered in Blender to design screens that are not live yet; where a still and the live stage differ, **the live stage is right** and the still shows intent.

- **Output:** AgX tone mapping, exposure 0.95, antialiasing, pixel ratio capped at 2 (1.5 on small screens). No post-processing.
- **Camera:** perspective, field of view 30 degrees. Orbit with damping 0.09, no panning, distance 0.12 to 4 m.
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

- **Self-light.** The chosen muscle also gives off its own colour at 0.45 (emissive), so it stays red and bright on its shadow side. Earlier colours without it measured only 1.4 to 2.9:1 against the neighbours, which is why the neighbours and the bones are now darker.
- **Others step back** when a muscle is chosen: they change to the dimmed material. They stay readable in shape; they are never hidden or made transparent by the choice itself.
- **Chosen without colour.** Three signs besides red: (1) the muscle is at least 3:1 brighter than the tissue beside it, measured on rendered pixels by mean luminance, also as seen with protanopia and deuteranopia (the design stills measure 3.8:1, 3.2:1 and 4.1:1; the app's test "chosen without colour" in `tests/atlas.spec.ts` measures the live canvas the same way and must pass after any change of light or colour); (2) a pale outline 1.3 px wide, `#ff6b52`, around its silhouette; (3) the pin and its card.
- **Framing:** a chosen muscle fills 44% of the stage height, a region at rest 82%. From some sides a muscle cannot be seen: then a line beside the view controls says so.
- **A region at rest** (today: the left shoulder and arm with ribs and spine) stands alone as a specimen: centred at 65% of the width, the glow behind it, no floor and no reflection. The way back from a muscle is called «Весь регион» / "Whole region", and the screen says in words that only this region is ready.
- **Proposed for the whole body:** it stands on a floor at 94% of the free height with a pool of light under the feet and a faint mirrored reflection (34% opacity, fading out within half the body's width). The camera looks from 24 degrees to the model's left and 3 degrees above, which keeps the face calm.
- **Proposed refinement of the chosen muscle** (in the stills, not live): a fine bump along the fibres and a self-light of a quarter of its colour, so that the shadow side stays red and the form reads as tissue, not plastic.

## Motion

- **Camera:** the most important motion. In three.js every value eases by frame-rate independent exponential damping (`MathUtils.damp`, lambda 7, frame step capped at 0.1 s): fast at first, settled in about 0.6 s. It can be interrupted at any moment: a drag takes over at once. In CSS the same move is 760 ms with `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Light and materials:** 420 ms ease-out; in three.js a muscle that is hidden or shown fades by damping, lambda 14. **Interface states:** 180 ms. **A new block of text:** opacity over 420 ms and a rise of 12 px over 520 ms. **The pin:** fades in 160 ms and follows the muscle while the camera moves.
- **Loading:** the dark stage and the glow first, then the canvas fades in over 760 ms once shaders are compiled. Frames are drawn only while something moves.
- **Reduced motion:** every duration becomes zero and the camera jumps to its goal.
- Never: idle rotation, intro sequences, smooth-scroll libraries, scroll-driven camera, custom cursors.

## Components

- **Brand (owner's choice).** The mark is “m.”, as anatomists write it before the Latin name of a muscle: a heavy bone m and a red full stop. Beside it stands the name, 19 px, weight 500. The mark stands on the baseline of the name and is as high as its capitals (0.731 em with its round overshoot); the gap is 0.53 em, about twice a word space, so the two do not read as one line of text. The tab icon is a separate drawing on the 16 px grid. Files, sizes, colours and what not to do: `docs/design/logo/README.md`.
- **Search:** one field for all muscles, a 46 px pill with a hair edge and a 5% bone fill; a magnifier at the start, the key hint `/` at the end. With more than one region, a region select sits inside the pill behind a hair divider. Focus: bone edge, `stage-lift` fill. **Results:** a `stage-lift` list, 16 px radius, 6 px padding; each result has the name over the Latin name in quiet serif italic; the active one has an 8% bone fill and a hair-strong outline. "Nothing found" is a quiet line in the same list.
- **Title stack:** the way back or the place in the session (label size, 44 px high), then the three names. The way back is ring, line, words and the key hint `Esc`.
- **Buttons:** one **solid** button a screen: 56 px pill, bone, ink text, key hint inside. **Line** button: the same pill with a hair-strong edge, edge turns bone on hover. **Round:** 56 px circle for "previous"; with its key hint it becomes a short pill. "Next muscle" and "previous" show the key hints `N` and `P`. **Small:** 44 px, 15 px text, for tools that act on the model ("Hide this muscle", "Only this muscle"); pressed is a bone edge. Pressed in: scale 0.985.
- **Fact rows:** a definition list. Each row: label column 9.6rem in quiet label type, then the fact in body type; a hairline above each row and under the last. A fact that is not checked yet is marked as a sample in words.
- **Answer line:** a single line to write on, 64 px high, type 24 to 34 px weight 300, a hair-strong line under it that turns bone and 2 px on focus.
- **Pin and card (owner's rule).** A bone dot, 11 px with a 2 px stage ring, sits on the muscle. A hairline (1 px, bone at 62%, 40 to 150 px long) joins it to a solid card: `stage-lift`, 1 px edge `rgb(241 235 225 / 0.16)`, radius 12 px, padding 10/14/11 px, at most 15rem wide. In the card: the name in the page language (15 px, 500), and under it the short Latin name, "m. biceps brachii" (serif italic 16 px, quiet). The card flips to the left of the dot when there is no room on the right. In a question the card is replaced by a ring with a question mark, so the answer is not given away.
- **View controls (owner's rule).** Groups of controls align at their start. The circles of the four views, the divider, the plain actions under it and the hint share one left edge; the words of the views start on the next edge, 10 px after the circle; the key hints 1 to 4 and R stand in their own column at the right. Rows are 38 px high (44 px on touch). The chosen view has a filled bone circle and bone text. They are native radio buttons: arrows move inside the group.
- **Hint:** one faint line under the controls that says how to turn the model: «Тяните, чтобы вращать. Колесо или щипок — масштаб.» It makes no claim about what can be seen.
- **Notices:** always present in quiet label type at the foot of the column: that AI and not a medical professional checked the content, the link to report an error, and the model credit (Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed). A note on the stage (loading, error, no 3D shape) is body type beside the model, with a line button when there is something to do.
- **Keys:** `/` search, `1` to `4` views, `R` reset, `Esc` back to the region, `N` and `P` for the next and previous muscle, `T` test, `Enter` for the solid button. Every key has a visible control that does the same. The arrow keys are not used for the next muscle, because they already move inside the view buttons and the search list. With touch no key hint is shown.

## Do's and Don'ts

### Do:
- **Do** let the model be the largest thing: at rest most of the free height, a chosen muscle 44%.
- **Do** put words directly on the stage and divide with hairlines.
- **Do** keep one solid button a screen, and make it the step that teaches: "Test yourself", "Answer", "Next".
- **Do** align every group of controls at its start, with keys in their own column.
- **Do** keep the pin card solid, with the page-language name over the short Latin name.
- **Do** say every state in words as well: chosen, hidden from this side, wrong, loading.
- **Do** keep a visible focus ring: 2 px bone, 3 px offset.

### Don't:
- **Don't** frame the screen like an admin panel: no top bar, side bar, cards around text, or tab bars. The earlier designs failed on this.
- **Don't** paint a muscle flat or hide its shading: the learner must still read its form.
- **Don't** use red for errors, or let colour be the only sign of anything.
- **Don't** put glass, blur or translucent panels over the model: tissue moves behind them and text loses contrast.
- **Don't** hide the main navigation on desktop, hijack scrolling, spin the model by itself, play an intro, or replace the cursor: each one takes time or control from a learner who has twenty minutes.
- **Don't** set text paler than `faint` or smaller than 14 px.
- **Don't** right-align a group of controls: the circles then form a ragged edge.
- **Don't** write an anatomy fact without a source that someone opened; a placeholder says that it is one.
