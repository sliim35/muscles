# 4. Interface: what the design hands to the build

Issue 4 produced a design, not a feature. The owner rejected the first design and three later options, and then approved "the stage": one lit model on a warm dark stage. [`docs/DESIGN.md`](../DESIGN.md) holds its rules and is the source of truth. This spec says what a Captain takes from the design, what the prototype only pretends to do, which promises a command checks, and which it does not check yet.

## What exists

| Where | What it is |
| --- | --- |
| `docs/DESIGN.md` | Tokens, type, layout, framing, the stage in three.js, motion, components. It marks what the owner approved and what is only proposed |
| `docs/design/stage/` | A static prototype of five screens (Today, a muscle in the Atlas, a question, the feedback, the end of a session) with their states, in both languages. It uses rendered stills, not three.js |
| `docs/design/stage/capture.mjs` | Opens every screen and state at eight sizes in both languages, checks it, walks through it by keyboard, and takes the pictures in `screenshots/` |
| `docs/design/stage/names.js` | The three names of all 242 muscles, written from `src/data/muscles.json` by `make-names.mjs` |
| `docs/design/logo/` | The mark "m.", the favicon and the app icons, with their rules |
| `src/components/viewer/` (issue 7) | The live Atlas screen |

Open the prototype from the disk: `docs/design/stage/index.html`. Its address parameters are listed in [`docs/design/stage/README.md`](../design/stage/README.md).

| Screen | 1440 x 900 | 1024 x 768 with touch |
| --- | --- | --- |
| A question | `3-question--ru--desktop.jpg`, `3-question--en--desktop.jpg` | `3-question--ru--tablet.jpg`, `3-question--en--tablet.jpg` |
| Feedback with two muscles compared | `4-feedback--ru--desktop.jpg`, `4-feedback--en--desktop.jpg` | `4-feedback--ru--tablet.jpg`, `4-feedback--en--tablet.jpg` |
| The end of a session | `5-end--ru--desktop.jpg`, `5-end--en--desktop.jpg` | `5-end--ru--tablet.jpg`, `5-end--en--tablet.jpg` |

All pictures are in `docs/design/stage/screenshots/`. Today is `1-arrive--…`, a muscle in the Atlas `2-explore--…`.

![The end of a session at 1440 px](../design/stage/screenshots/5-end--ru--desktop.jpg)

![Feedback: two muscles compared, at 1024 x 768 with touch](../design/stage/screenshots/4-feedback--ru--tablet.jpg)

## Approved and proposed

**Approved by the owner:** the design language as it stands on the live Atlas screen; view controls aligned at their start; the label beside a muscle as a solid card; the logo "m."; sizes from 1024 px, with phones postponed.

**Proposed, not yet seen by the owner:** the Today screen, the question, the five kinds of feedback, the comparison of two muscles, the end of a session, the whole-body resting view, the "Brighter" switch, and the loading, error, empty and "no 3D shape" states. Build them as drawn, and show the owner the first one before building the rest.

## Sizes

Opened and checked: 1024x768, 1180x820 and 1366x1024 with touch (tablets held sideways), 1024x768, 1280x720 and 1366x650 with a mouse, 1440x900 and 1920x1080. Phones are postponed: nobody designs or tests them now. Under 960 px the page falls back to the stage on top with the text under it. That fallback serves a desktop zoomed to 200%; it is opened for the five screens only, and it is not a phone design.

## What a feature must keep

1. **Three names**, always in this order: the page language, Latin in serif italic marked `lang="la"`, the other language. Every name comes from the records. A word of a title is never split.
2. **The pin and its card.** A dot on the muscle, a hairline, and a solid card with the name in the page language over the short Latin name. In a question the card is a ring with a question mark. The card never lies over words, controls or another card ("Where the name card stands" in `docs/DESIGN.md`).
3. **Hidden and hardly visible.** Decided from the picture on the screen, for each limb of a comparison by itself. A hidden muscle has no pin and no card pointing at it, and words say that it cannot be seen. A hardly visible muscle keeps its pin, and words say so.
4. **Framing.** One rule: "Framing" in `docs/DESIGN.md`.
5. **Chosen without colour.** The chosen muscle is at least 3:1 brighter than the tissue beside it on the rendered canvas, also with protanopia and deuteranopia, and it has an outline and the pin. A wrong answer is never shown in the red of the chosen muscle.
6. **View controls** start on one left edge, with the key hints in their own column. The four views are radio buttons. A learner never has to turn the model to answer: every view has a button and a key.
7. **One solid button a screen**, on the first screen of the window, with its key hint. Keys: `/` search, `1` to `4` views, `R` reset, `Esc` back, `N` and `P` next and previous muscle, `T` test, `Enter` the solid button. A key that moves the focus into a field is not typed into it.
8. **Touch:** every target is at least 44 px wide and 44 px high, no key hint is shown, nothing depends on hover.
9. **Text** is at least 14 px and at least 4.5:1 against the pixels really behind it. No text lies over the model, except on a solid card. The line of the answer field has 3:1 against the stage.
10. **Always whole on the screen, without scrolling:** the line that AI and not a medical professional checked the content, "Report an error", and the model credit "Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed".
11. **Search** opens the muscle that was chosen and no other. A closed list holds nothing to choose. With one region there is no region select, and the search stays in that region.
12. **Feedback** has five kinds, each with its own sign and words (below). The asked muscle keeps the title in all of them.
13. **Never:** hidden main navigation on desktop, hijacked scrolling, an intro, idle rotation, a custom cursor, pale or tiny text, glass over the model, a name on the picture of another muscle.

## Feedback

The checker of [`12-answers.md`](12-answers.md) gives four results, and "I don't remember" is a fifth path that never reaches it.

| Result | The screen says | Stage |
| --- | --- | --- |
| Correct | A tick on a filled disc, «Верно.» | The asked muscle, lit, with its card |
| Nearly correct | A wave, «Почти.», the learner's answer, and why it is not enough | The same |
| Another muscle | A cross, «Не то.», and the row «Вы назвали» with the three names of that muscle | Both muscles side by side, each in its own limb with its own card: "Correct answer" and "Your answer". The named muscle is lit in bone, never in red |
| Another muscle that has no 3D shape | The same, and the row says that it has no shape yet | The asked muscle alone |
| Unknown input | A question mark, «Такого названия мы не нашли.», the learner's answer, that it counts as wrong, and the way to report a name the checker should know | The asked muscle alone |
| Skipped | A dash, «Запомним.» | The asked muscle alone |

The learner's answer is quoted as typed where the screen shows nothing else of it (nearly correct, unknown input). It wraps anywhere inside the column and stops after three lines. An empty answer is not sent: the field asks for a name or for "I don't remember". The last line says when the muscle returns, in the words of [`11-review-schedule.md`](11-review-schedule.md): a missed muscle is asked again at the end of the session.

## The end of a session

After the last answer, or when the learner presses "End" in a question.

- **Finished:** the headline «Занятие окончено», the count of answers as four pairs with the signs of feedback (correct, nearly, wrong, not remembered), then the solid button «Посмотреть ошибки» and the line button «Готово». Under them: «Стоит повторить», the missed muscles as links to the Atlas with both names, and «Ближайшие повторения», the number due on each of the next seven days (`forecast` in the review schedule).
- **Left early:** the headline «Занятие прервано», how many of the questions were answered, and the solid button «Продолжить занятие». Answers that were given are kept.
- The buttons stand before the two lists, so that they are on the first screen of a low window. The model stands at rest.

## States

| State | What the learner sees | In the prototype |
| --- | --- | --- |
| Loading | A note above the view controls with the bytes loaded. Questions already work on stills | `?state=loading` |
| The model failed | The same place: what happened, that the session goes on with stills, and "Try again" | `?state=error` |
| No 3D shape yet | The page of the muscle as usual, a sentence that it is learned by text for now, nothing lit and no pin. In the search list the muscle carries the same words | `?m=explore&id=ta2-2475`, in one region `?scope=arm&m=explore&id=ta2-2520` |
| Nothing due | "All done for today", with the way to the Atlas | `?state=empty` |
| Hardly visible from this side | The pin and card stay; a line above the view controls says so | `?m=explore&view=back` |
| Hidden from this side | No pin and no card; a line above the view controls says so. In a comparison the card of that limb says so and has no line | `?m=explore&view=right`, `?m=feedback&view=back` |
| One region ready | The region alone as a specimen, its card, a sentence that only this region is ready, and no region select | `?scope=arm` |
| Longest names | The longest Russian name (`ta2-2525`, 46 characters), the longest Latin and English names (`ta2-2238`, 54 and 50) and the longest single word (`ta2-2156`, 28) as a type sample: the title, the three cards and nothing lit, because the prototype has no picture of these muscles | `?m=explore&state=sample&id=ta2-2525` |

## Checks

`node docs/design/stage/capture.mjs` must end with "no problems found". It checks the prototype, not the app. Every promise in this spec is in one of the two lists.

**Checked by the command**, in both languages at all eight sizes unless said otherwise:

- `names.js` is what `make-names.mjs` writes from the records; the title, the Latin name, the other name, the older Latin form, the name card and the row «Вы назвали» show the names of the record of that muscle.
- The three names stand in their order. No title is wider than its box, which a split word would make it.
- The expected number of name cards is found, each stays on the screen, holds its text, lies over no word, no control and no other card, and is joined to its line. The same for a note on the stage.
- The words "cannot be seen" and "can hardly be seen" agree with the red pixels counted on the screenshot, for the body and for the first limb of a comparison. A hidden muscle has no pin.
- The model stands by the framing rule: its share of the stage height, its width cap and its place, at rest, with a chosen muscle and in a comparison.
- The three notices are whole on the first screen, at the top of the page and after scrolling to its end, and nothing lies over them.
- There is one solid button, on the first screen and above the notices. From 900 px of height none of the five screens scrolls; in a lower window only Today and the question are held to that.
- With touch every control is at least 44 px wide and at least 44 px high, each tested by itself, the links in the notices too, and no key hint is shown.
- Text is at least 14 px, stays on the screen, and reaches 4.5:1 against the pixels behind it. The line of the answer field reaches 3:1 against the stage.
- No page scrolls sideways, logs an error or misses a file, and axe finds nothing (WCAG 2.2 A and AA rules).
- Each kind of feedback shows its parts and no others: the learner's answer, the named muscle, the comparison.
- An answer of 100 letters without a space, Latin and Cyrillic, stays inside the column and takes at most three lines.
- With one region there is no region select, and every muscle named on the screen is of that region.
- By keyboard, at 1440x900: the skip link moves the focus into the content; Enter starts the session; every control on Today can be reached and shows a focus ring; the keys for views, search, next, previous, test and back work; a key that opens the question is not typed into the answer; the search opens the muscle that was chosen; a closed list holds nothing to choose; an empty answer is not sent; six answers give the four results and the comparison only for the pictured mix-up; two answers lead from Today to the end of the session, Enter there opens what was missed, "End" leads to the early end and Enter goes back into the session; "Next muscle" and "Previous" also work by pointer; in one region the search finds no muscle of the face.
- Motion at 1440x900: the camera moves through the middle, can be turned back half way without a jump, and comes back to rest. With reduced motion no element has a transition or animation longer than 1 ms, and the camera is at its goal 150 ms after the press.
- A desktop zoomed to 200% (the five screens): the text checks above, and at least 220 px of the model are visible.
- The checks see what they are for: before anything else the command puts a card over the view controls, moves one comparison card onto the other, narrows a touch target to 26 px and pushes the notices off the screen, and fails if any of the four is not reported.

**Not checked yet** by any command:

- Chosen without colour (3:1 against the neighbours, also with protanopia and deuteranopia). It was measured once by hand on the stills. The app must measure its own canvas.
- Whether the muscle that was named by mistake can be seen in its limb: its words come from the measurement of the still (`make-images.mjs`), and the command does not count its pixels on the screenshot, because it is lit in bone and not in red.
- Anything about the live screen: the command opens the prototype only. Each point of "What a feature must keep" needs its own Playwright test in the app.
- Feedback and the end of a session with a long asked name, with many misses, or with no misses.
- That no word in a card is split. The width of a card is built so that it cannot happen, and no check reads the lines of a card.
- That a screen reader announces a verdict, a note on the stage or "cannot be seen".
- Focus rings outside the Today screen, forced colours, and that nothing depends on hover.
- The keys on a Russian keyboard layout. The prototype maps them (`т` for N, `з` for P and so on), and no check presses them.
- The fallback under 960 px beyond the five screens, and phones.

## What the prototype only pretends

- **The model.** The pictures are Blender renders of the Z-Anatomy model from four sides. The camera is a 2D move over them. The real stage is three.js with the lights and materials in `docs/DESIGN.md`.
- **Muscles.** Only the biceps brachii muscle has pictures, and the brachialis muscle has them for the comparison. Any other muscle opens with its real names, the model at rest and a note that the prototype has no picture of it. Questions always ask the biceps brachii muscle.
- **The checker.** A small stand-in knows every name in the records, "M." for "Musculus", and when a typed word is a part of the asked name. The app uses `src/lib/answers`.
- **The session.** Started from Today, it stands at question 17 of 18, so that two answers lead to its end. The counts, the missed muscles and the coming week are samples and are marked as such.
- **Facts.** Every fact row says "To come". Do not copy any of it as content.
- **Zoom.** The hint mentions the wheel and a pinch, which only the live stage has.

## What the live Atlas screen must follow

The live screen (#42, branch `issue-7-viewer`, read at commit `3e3c17b1`) and the prototype agree on framing, the free area, the shade, the pin line, the title that never splits a word, the brand mark, the keys `N` and `P` with their hints, and the words "no 3D shape" in the search list. These differ, and the design is meant:

1. **Hidden muscle:** no pin and no card, and a line in words above the view controls. Live shows a hollow dot with the card and no words.
2. **Hardly visible muscle:** the pin and card stay, and a line in words says so. Live has no such state.
3. **Notices:** whole on the screen without scrolling at every supported size and in every state. Live keeps them at the end of the column, and its test opens 1440x900 only.
4. **Touch targets:** 44 px in both directions for the links in the notices too. Live tests both directions for the header, the view controls and the buttons, and not for these links.
5. **Search:** at least 340 px wide once the region select arrives (live: 300 px).
6. **An older Latin form** stands under the Latin name behind the word "also".

Only limits of the prototype, which the live screen must not copy: the 2D camera, the pin that waits 380 ms for the camera, the Blender materials, the single pictured muscle, and the simpler way of placing the name card. The live screen keeps its own placement, which is tested for every muscle: 12 px from the text column, the view controls, the header and the window edge.

## Content rules kept from the first spec

- **Text.** Every visible string lives in `src/locales/` in both languages, and a page renders one language. Russian plural forms need three variants: use `Intl.PluralRules`.
- **Names.** Latin and English come from Terminologia Anatomica 2, Russian from the official Russian terminology, as `src/data/muscles.json` holds them. The card and lists show the TA2 form. The older form that Russian courses use (`names.ru.printedLatin`) is shown as "also" on the muscle page when it differs by more than "M.".
- **Answers and search** accept the TA2 Latin name, every older form, "Musculus" in full or as "M.", and the Russian and English names. "е" and "ё" are one letter.
- **A fact without a checked source** is shown as missing. The row is not left out.
- **Error reports** carry what the page knows: the muscle, the question, the learner's answer and the page language.

## Not designed yet

- Progress, and the return after missed days.
- The card that introduces a group of muscles before new ones.
- "Find the muscle" on the model, and text questions other than naming.
- The error report form, the credits page, settings, import and export of progress.
- The list of all muscles as a screen of its own: today it is the search field.
- The end of a session without misses.
- Phones.

## Still weak

- At 1024x768 the two limbs of a comparison are small (20% of the stage height each), and their cards take the top of the stage, close to "End".
- In a window under 900 px high the page of a muscle, the feedback and the end of a session can be longer than the window. The solid button stays on the first screen, and the rest scrolls under the notices.
- Under 760 px of height the hint about turning is dropped.
- The origin of "m." and of *musculus* in the logo notes is sourced from Wiktionary only.
