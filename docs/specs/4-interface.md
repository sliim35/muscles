# 4. Interface: what the design hands to the build

Issue 4 produced a design, not a feature. The owner rejected the first design and three later options, and then approved "the stage": one lit model on a warm dark stage. [`docs/DESIGN.md`](../DESIGN.md) holds its rules and is the source of truth. This spec says what a Captain takes from the design, what the prototype only pretends to do, and how a feature shows that it followed the design.

The earlier version of this spec described the rejected design. Its rules about content, which did not depend on the look, are kept below in short form.

## What exists

| Where | What it is |
| --- | --- |
| `docs/DESIGN.md` | Tokens, type, layout, the stage in three.js, motion, components. It marks what the owner approved and what is only proposed |
| `docs/design/stage/` | A static prototype of four moments (Today, a muscle in the Atlas, a question, the answer), with its states, in both languages. It uses rendered stills, not three.js |
| `docs/design/stage/capture.mjs` | Opens every moment at eight sizes, checks it and takes the pictures in `screenshots/` |
| `docs/design/logo/` | The mark "m.", the favicon and the app icons, with their rules |
| `src/components/viewer/` (issue 7) | The live Atlas screen. Where it differs from the stills, the live screen is right |

Open the prototype from the disk: `docs/design/stage/index.html`. The address takes `m` (`arrive`, `explore`, `question`, `feedback`), `lang=en`, `view`, `scope=arm`, `state` (`loading`, `error`, `noshape`, `empty`), `result`, `long` and `bright`.

![A muscle in the Atlas at 1440 px](../design/stage/screenshots/2-explore--ru--desktop.jpg)

![The same at 1024 x 768 with touch](../design/stage/screenshots/2-explore--ru--tablet.jpg)

![The answer: two muscles compared](../design/stage/screenshots/4-feedback--ru--desktop.jpg)

## Approved and proposed

**Approved by the owner:** the design language as it stands on the live Atlas screen; view controls aligned at their start; the label beside a muscle as a solid card; the logo "m."; sizes from 1024 px, with phones postponed.

**Proposed, not yet seen by the owner:** the Today screen, the question, the answer with two muscles compared, the whole-body resting view, the "Brighter" switch, and the loading, error, empty and "no 3D shape" states. Build them as drawn, and show the owner the first one before building the rest.

## Sizes

Supported: 1024x768, 1180x820 and 1366x1024 (tablets held sideways: touch, no hover, no keys), 1440x900 and 1920x1080, and small or short windows such as 1280x720 and 1366x650. Phones are postponed: nobody designs or tests them now. Under 960 px the page falls back to the stage on top with the text under it. That fallback serves a desktop zoomed to 200% and must stay usable, but it is not a phone design.

## What a feature must keep

1. **Three names**, always in this order: the page language, Latin in serif italic marked `lang="la"`, the other language.
2. **The pin and its card.** A dot on the muscle, a hairline, and a solid card with the name in the page language over the short Latin name. In a question the card is a ring with a question mark. The card never lies over words or controls: see "Tight windows" in `docs/DESIGN.md`.
3. **Chosen without colour.** The chosen muscle is at least 3:1 brighter than the tissue beside it on the rendered canvas, also with protanopia and deuteranopia, and it has an outline and the pin. A wrong answer is never shown in the red of the chosen muscle: the named muscle is lit in bone, with a cross and the words "Your answer".
4. **View controls** start on one left edge, with the key hints in their own column. The four views are radio buttons. A learner never has to turn the model to answer: every view has a button and a key.
5. **One solid button a screen**, with its key hint. Keys: `/` search, `1` to `4` views, `R` reset, `Esc` back, `N` and `P` next and previous muscle, `T` test, `Enter` the solid button.
6. **Touch:** every target is at least 44 px, no key hint is shown, nothing depends on hover.
7. **Text** is at least 14 px and at least 4.5:1 against the pixels really behind it. No text lies over the model, except on a solid card.
8. **Always on the screen:** the line that AI and not a medical professional checked the content, "Report an error", and the model credit "Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed".
9. **Never:** hidden main navigation on desktop, hijacked scrolling, an intro, idle rotation, a custom cursor, pale or tiny text, glass over the model.

## States

| State | What the learner sees | In the prototype |
| --- | --- | --- |
| Loading | A note above the view controls with the bytes loaded. Questions already work on stills | `?state=loading` |
| The model failed | The same place: what happened, that the session goes on with stills, and "Try again" | `?state=error` |
| No 3D shape yet | The muscle page as usual, a dashed ring with the card "No 3D shape", and a sentence that the muscle is learned by text | `?m=explore&state=noshape` |
| Nothing due | "All done for today", with the way to the Atlas | `?state=empty` |
| Hidden from this side | A line beside the view controls says so, and the pin is not shown | `?m=explore&view=back` |
| One region ready | The region alone as a specimen, its card, and a sentence that only this region is ready | `?scope=arm` |
| Longest name | 46 characters in Russian wrap in the title and in the card | `?m=explore&long=1` |

## What the prototype only pretends

- **The model.** The pictures are Blender renders of the Z-Anatomy model from four sides. The camera is a 2D move over them. The real stage is three.js with the lights and materials in `docs/DESIGN.md`.
- **Muscles.** Only the biceps brachii and brachialis muscles have pictures. "Next" and "previous" switch to a sample with the longest name.
- **Facts and numbers.** Every fact row says "To come". The counts on the Today screen are samples and are marked as such. Do not copy any of it as content.
- **Answers.** The prototype accepts a short list of spellings and knows one mix-up.
- **Zoom.** The hint mentions the wheel and a pinch, which only the live stage has.

## Content rules kept from the first spec

- **Text.** Every visible string lives in `src/locales/` in both languages, and a page renders one language. Russian plural forms need three variants: use `Intl.PluralRules`.
- **Names.** Latin and English come from Terminologia Anatomica 2, Russian from the official Russian terminology, as `src/data/muscles.json` holds them. The card and lists show the TA2 form. The older form that Russian courses use (`names.ru.printedLatin`) is shown as "also" on the muscle page when it differs by more than "M.".
- **Answers and search** accept the TA2 Latin name, every older form, "Musculus" in full or as "M.", and the Russian and English names. "е" and "ё" are one letter.
- **The checker** reports four outcomes: correct, nearly correct, another muscle (with its identifier) and not recognised. "I don't remember" is a fifth path that never reaches the checker.
- **A fact without a checked source** is shown as missing. The row is not left out.
- **Error reports** carry what the page knows: the muscle, the question, the learner's answer and the page language.

## Not designed yet

- Progress, the end of a session, and the return after missed days.
- The card that introduces a group of muscles before new ones.
- "Find the muscle" on the model, and text questions other than naming.
- The error report form, the credits page, settings, import and export of progress.
- The list of all muscles as a screen of its own: today it is the search field.
- Phones.

## Still weak

- The contrast of the chosen muscle was measured by the Designer on stills only. The live canvas is measured by the app's own test.
- At 1024x768 the two limbs of a comparison stand close to the view controls, and with the longest name the first card covers a shoulder.
- Under 760 px of height the hint about turning is dropped.
- The origin of "m." and of *musculus* in the logo notes is sourced from Wiktionary only.

## Tests

A feature starts with a Playwright test of what the learner does. For the design, the test also shows:

- the three names in order, in both languages;
- every action by keyboard, and no key hint with touch;
- at 1024x768 with touch and at 1440x900: no sideways scroll, targets of 44 px with touch, the solid button on the first screen, and no card or note over words or controls;
- text contrast of 4.5:1 against the rendered page, and the chosen muscle at 3:1 against its neighbours;
- motion switched off when the system asks for that.

`node docs/design/stage/capture.mjs` runs these checks on the prototype and must end with "no problems found".
