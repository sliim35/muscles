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

1. **Three names**, always in this order: the page language, Latin in serif italic marked `lang="la"`, the other language. Every name comes from the records. A name breaks at a space or after a hyphen that it has, and nowhere else, in a title and in a card.
2. **The pin and its card.** A dot on the muscle, a hairline, and a solid card with the name in the page language over the short Latin name. In a question the card is a ring with a question mark. The card never lies over words, controls or another card, and keeps 12 px from the text column, the view controls and the window edge ("Where the name card stands" in `docs/DESIGN.md`).
3. **Hidden and hardly visible.** Decided from the picture on the screen, for each limb of a comparison by itself. A hidden muscle has no pin and no card pointing at it, and words say that it cannot be seen. A hardly visible muscle keeps its pin, and words say so. The words are said whether or not the model has loaded.
4. **Framing.** One rule: "Framing" in `docs/DESIGN.md`.
5. **Chosen without colour.** The chosen muscle is at least 3:1 brighter than the tissue beside it on the rendered canvas, also with protanopia and deuteranopia, and it has an outline and the pin. A wrong answer is never shown in the red of the chosen muscle.
6. **View controls** start on one left edge, with the key hints in their own column. The four views are radio buttons. A learner never has to turn the model to answer: every view has a button and a key.
7. **One solid button a screen**, on the first screen of the window, with its key hint. Keys: `/` search, `1` to `4` views, `R` reset, `Esc` back, `N` and `P` next and previous muscle, `T` test, `Enter` the solid button. A key that moves the focus into a field is not typed into it.
8. **Touch:** every target is at least 44 px wide and 44 px high, no key hint is shown, nothing depends on hover.
9. **Text** is at least 14 px and at least 4.5:1 against the pixels really behind it. No text lies over the model, except on a solid card. The line of the answer field has 3:1 against the stage.
10. **Always whole on the screen, without scrolling:** the line that AI and not a medical professional checked the content, "Report an error", and the model credit "Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed".
11. **Search** opens the muscle that was chosen and no other. A closed list holds nothing to choose. The list ends inside the window, scrolls, and keeps the active row in sight. With one region there is no region select, and the search stays in that region.
12. **Feedback** has five kinds, each with its own sign and words (below). The asked muscle keeps the title in all of them. No muscle is shown that the learner did not name.
13. **Never:** hidden main navigation on desktop, hijacked scrolling, an intro, idle rotation, a custom cursor, pale or tiny text, glass over the model, a name on the picture of another muscle.

## Feedback

The checker of [`12-answers.md`](12-answers.md) gives four results, and "I don't remember" is a fifth path that never reaches it.

| Result | The screen says | Stage |
| --- | --- | --- |
| Correct | A tick on a filled disc, «Верно.» | The asked muscle, lit, with its card |
| Nearly correct | A wave, «Почти.», the learner's answer, and why it is not enough | The same |
| Another muscle | A cross, «Не то.», and the row «Вы назвали» with the three names of that muscle | Both muscles side by side, each in its own limb with its own card: "Correct answer" and "Your answer". The named muscle is lit in bone, never in red |
| Another muscle that has no 3D shape | The same, and the row says that it has no shape yet | The asked muscle alone |
| Another muscle, of a region that is not being learned | The same, and the row says «Эта мышца из другой области.» / "This muscle belongs to another region." | The asked muscle alone |
| A name that several muscles share (`other` with more than one ID) | A cross, «Не то.», the learner's answer, and «Так называется не одна мышца, а N. Какую из них вы имели в виду, мы не знаем, поэтому не показываем ни одну.» / "N muscles have this name. We cannot tell which one you meant, so we show none of them." No row «Вы назвали» | The asked muscle alone |
| Unknown input | A question mark, «Такого названия мы не нашли.», the learner's answer, that it counts as wrong, and the way to report a name the checker should know | The asked muscle alone |
| Skipped | A dash, «Запомним.» | The asked muscle alone |

The learner's answer is quoted as typed where the screen shows nothing else of it (nearly correct, unknown input, a name of several muscles). It wraps anywhere inside the column and stops after three lines. An empty answer is not sent: the field asks for a name or for "I don't remember", in the page language, also after the language is changed.

- **A shared name.** Six texts in the records name two muscles each ([`12-answers.md`](12-answers.md)). When the asked muscle is one of the two, the checker says nearly correct. When it is not, it says another muscle with both IDs, and the screen picks neither.
- **What the answer named is kept as it is.** The address of the feedback holds the IDs that the checker gave, and a reload shows the same screen. A muscle of another region stays that muscle. An ID that the records do not have is not replaced by any muscle: the screen shows unknown input.
- **The last line** says when the muscle returns ([`11-review-schedule.md`](11-review-schedule.md)), and promises only what is true:

| After | The line |
| --- | --- |
| A miss in the session, when the attempts of the day reach this muscle | «Спросим ещё раз в конце занятия.» / "We will ask again at the end of the session." |
| A missed correction, on the same condition | «Спросим ещё раз в конце исправлений.» / "We will ask once more at the end of the corrections." |
| A miss that the attempts of the day do not reach | «На сегодня исправления закончились: их 12 в день. Мышца вернётся не раньше завтра.» / "Today's corrections are used up: there are 12 a day. It comes back tomorrow at the earliest." |
| A right or nearly right correction | «Исправлено. Мышца вернётся не раньше завтра.» / "Corrected. It comes back tomorrow at the earliest." |
| A right or nearly right answer in the session | the interval of the schedule; «Вернётся через 3 дня.» and «Вернётся через 2 дня.» in the prototype are samples |

The attempts reach a muscle when the attempts used today, plus the misses that wait before it, are fewer than 12. A missed correction goes to the back of the list, so all the other misses wait before it.

## The end of a session

A session has three parts: the questions, the corrections, and the finished screen. "End" can be pressed in a question and on its feedback.

- **Corrections.** After the last question the misses of the day come again, in the order they were made (`correctionItems`). The place in the session reads «Исправление ошибок: осталось N» / "Corrections: N left". A right or nearly right answer takes the muscle off the list, a miss puts it at the back, and each answer uses one of the 12 attempts of the day (`correctionCap`). When the list is empty or the attempts are used up, the finished screen follows.
- **"End".** A graded answer counts, also when "End" is pressed on its feedback. «Продолжить занятие» opens the next question without an answer. A question that is open and not answered does not count. After the last question "End" leads to the corrections, or to the finished screen when no attempt is left. In the corrections it leads to the finished screen.
- **Finished:** the headline «Занятие окончено», the count of answers as four pairs with the signs of feedback (correct, nearly, wrong, not remembered), then the solid button «Посмотреть ошибки» and the line button «Готово». If misses are left without a correction, a line says «Без исправления остались мышцы: N. Они вернутся не раньше завтра.» / "Muscles left without a correction: N. They come back tomorrow at the earliest." Under them: «Стоит повторить», the missed muscles as links to the Atlas with both names, and «Ближайшие повторения», the number due on each of the next seven days (`forecast` in the review schedule).
- **Left early:** the headline «Занятие прервано», how many of the questions were answered («Отвечено 7 из 18.»), and the solid button «Продолжить занятие». Answers that were given are kept.
- The buttons stand before the two lists, so that they are on the first screen of a low window. The model stands at rest.

## States

| State | What the learner sees | In the prototype |
| --- | --- | --- |
| Loading | A note above the view controls with the bytes loaded. Questions already work on stills | `?state=loading` |
| The model failed | The same place: what happened, that the session goes on with stills, and "Try again" | `?state=error` |
| No 3D shape yet | The page of the muscle as usual, a sentence that it is learned by text for now, nothing lit and no pin. In the search list the muscle carries the same words | `?m=explore&id=ta2-2475`, in one region `?scope=arm&m=explore&id=ta2-2520` |
| Nothing due | "All done for today", with the way to the Atlas | `?state=empty` |
| Loading or failed, and the muscle cannot be seen | Both: the note about the model, and the line about the muscle above the view controls | `?m=question&view=right&state=loading`, `?m=question&view=back&state=error` |
| Hardly visible from this side | The pin and card stay; a line above the view controls says so | `?m=explore&view=back` |
| Hidden from this side | No pin and no card; a line above the view controls says so. In a comparison the card of that limb says so and has no line | `?m=explore&view=right`, `?m=feedback&view=back` |
| One region ready | The region alone as a specimen, its card, a sentence that only this region is ready, and no region select | `?scope=arm` |
| Longest names | The longest Russian name (`ta2-2525`, 46 characters), the longest Latin and English names (`ta2-2238`, 54 and 50), the longest word (`ta2-2156`, 28, with two hyphens) and the longest part without a hyphen in Russian (`ta2-2196`, 20) as a type sample: the title, the three cards and nothing lit, because the prototype has no picture of these muscles. The key `N` walks the sample through every muscle | `?m=explore&state=sample&id=ta2-2525` |
| A name of two muscles | The feedback above, with the learner's words | `?m=feedback&named=ta2-2532,ta2-2685` |
| An answer from another region | The feedback above | `?scope=arm&m=feedback&named=ta2-2638` |
| Corrections | A question, its feedback at the limit of the day, and the finished screen with misses put off | `?m=question&n=18&fix=3`, `?m=feedback&result=skip&n=18&fix=2&tries=11`, `?m=end&over=2` |

## Checks

`node docs/design/stage/capture.mjs` must end with "no problems found". It checks the prototype, not the app. Every promise in this spec is in one of the two lists.

**Checked by the command**, in both languages at all eight sizes unless said otherwise. What a screen must show is worked out from what was asked for (the screen, the record, the view, the language, the place in the session), from the records and from the measurements of the stills. It is not read from what the page drew.

- `names.js` is what `make-names.mjs` writes from the records.
- **One solid button:** every screen and state has exactly one, with the words of that screen, on the first screen and above the notices. A type sample has none. From 900 px of height none of the five screens scrolls; in a lower window only Today and the question are held to that.
- **Names:** the page of a muscle and the feedback show the three names of the record that was asked for, in their order, with the older Latin form. Today, a question and the end of a session show no such block, and a question shows no name of a muscle at all.
- **Whole words:** the drawn lines of every title, card, row «Вы назвали» and missed muscle are read letter by letter: a line ends at a space or after a hyphen. No title is wider than its column. As a type sample this is done for every name of the 242 records at 1024x768 and 1440x900, with the three kinds of card.
- **Pins:** the screen has the pin that follows from the request: a card for one muscle, a ring in a question, two cards in a comparison, the card of the region on Today with one region, and none for a muscle that cannot be seen. Each card names the muscle of its record, its dot stands within 2 px of the measured place of that muscle, and its line joins dot and card; this holds for each card of a comparison by itself. The line of a single card and of the ring is at least 40 px long.
- **Cards:** each stays on the screen, holds its text, is at most 270 px wide (238 px in a comparison under 1280 px), keeps 12 px from the text column, the view controls and the window edge, and lies over no word, no control and no other card. A note on the stage is there when the model loads, has failed, or has no still, and only then.
- **Cannot be seen:** the line above the view controls is «С этой стороны мышца не видна.» or «…почти не видна.» exactly when the measurement of the still says so, also while the model loads or has failed. It agrees with the red pixels counted on the screenshot, for the body and for the first limb of a comparison. In a comparison the card of a hidden muscle says so and has no dot and no line.
- **Framing:** the share of the stage height, the width cap and the place, at rest and with a chosen muscle. In a comparison each limb by itself: the asked muscle's share and place in the first, the same scale and the same point of the limb at 85% in the second; and the second muscle, its dot and its line 12 px clear of the view controls, out of the dark under them and inside the free area.
- **Feedback:** each kind shows its parts and no others: the result that follows from the answer, the learner's answer, the row «Вы назвали», the comparison, the line about another region, the line about a shared name, and the last line with the promise that is true for this answer. The words are compared with the ones in the command.
- **The session:** the place reads «Вопрос N из 18» or «Исправление ошибок: осталось N»; the finished screen names the misses that got no correction, or says nothing; the early end says how many answers count.
- The three notices are whole on the first screen, at the top of the page and after scrolling to its end, and nothing lies over them.
- With touch every control is at least 44 px wide and at least 44 px high, each tested by itself, the links in the notices too, and no key hint is shown.
- Text is at least 14 px, stays on the screen, and reaches 4.5:1 against the pixels behind it. The line of the answer field reaches 3:1 against the stage.
- No page scrolls sideways, logs an error or misses a file, and axe finds nothing (WCAG 2.2 A and AA rules).
- An answer of 100 letters without a space, Latin and Cyrillic, stays inside the column and takes at most three lines.
- With one region there is no region select, and every muscle named on the screen is of that region, but for the learner's own answer, which then carries the line about another region.
- **By keyboard, at 1440x900:** the skip link moves the focus into the content; Enter starts the session; every control on Today can be reached and shows a focus ring; the keys for views, search, next, previous, test and back work; a key that opens the question is not typed into the answer; the search opens the muscle that was chosen; a closed list holds nothing to choose; an empty answer is not sent, and its message is in the page language, follows a change of language both ways and goes when the learner writes; six answers give the four results and the comparison only for the pictured mix-up; "Next muscle" and "Previous" also work by pointer; in one region the search finds no muscle of the face.
- **Answers that are kept:** «Червеобразные мышцы» (in English "mm. lumbricales") gives another muscle with two IDs, the line about a shared name, the learner's words, no row «Вы назвали» and no comparison; "Biceps femoris muscle" typed while the shoulder and arm are learned gives that muscle with the line about another region; both read the same after a reload. `named=ta2-0000` gives unknown input, with no other muscle and no comparison.
- **A whole session:** from Today, question 17 answered right and question 18 missed lead to the corrections with three misses; a missed correction stays on the list and is promised once more; three right corrections lead to the finished screen, which names nothing as put off; Enter there opens what was missed. At the limit of the day the last line promises nothing for today, and the finished screen names what was put off. "End" in question 7 counts 6 answers and goes on with question 7; "End" on the feedback of question 7 counts 7, also after a reload, and goes on with question 8; "End" on the feedback of question 18 leads to the corrections, and "End" there to the finished screen.
- **The list of results** at 1366x650 and at 200% zoom, with "intertrans": it ends inside the window; a new list has no active row; the first ArrowUp goes to the last row; every active row is in sight; the field names the active row, and no row after the list is built again. At 200% the list is longer than the window and scrolls.
- Motion at 1440x900: the camera moves through the middle, can be turned back half way without a jump, and comes back to rest. With reduced motion no element has a transition or animation longer than 1 ms, and the camera is at its goal 150 ms after the press.
- **A desktop zoomed to 200%** (the five screens): the text checks above; the chosen muscle itself has 50% of the band, the asked muscle of a comparison 27%, the model at rest 90%, each whole in the band on the first screen, from the measurements of the still; and the lit muscle is counted on the screenshot.
- **The checks see what they are for.** Before anything else the command breaks the page on purpose and fails if a fault is not reported: a card over the view controls, one comparison card on the other, a touch target of 26 px, the notices off the screen; the solid button taken away on each of the five screens, a second one added, and one with the words of another screen; the names taken away and renamed; a name shown in a question; the pin of one muscle taken away, renamed, moved off its muscle, without its line, with a line of 20 px; the ring of a question taken away; a pin for a muscle that cannot be seen; each card of a comparison taken away, renamed, without its line, moved off its muscle; the second limb at another scale and under the view controls; the line about a hidden muscle emptied while the model loads, and the note about a failed model taken away; a word broken in a card and in a title; a muscle shown for a shared name; and a promise to ask again at the limit of the day.

**Not checked yet** by any command:

- Chosen without colour (3:1 against the neighbours, also with protanopia and deuteranopia). It was measured once by hand on the stills. The app must measure its own canvas.
- Whether the muscle that was named by mistake can be seen in its limb: its words come from the measurement of the still (`make-images.mjs`), and the command does not count its pixels on the screenshot, because it is lit in bone and not in red.
- Anything about the live screen: the command opens the prototype only. Each point of "What a feature must keep" needs its own Playwright test in the app.
- Feedback and the end of a session with a long asked name, with many misses, or with no misses.
- The real checker and the real schedule: the prototype has a stand-in checker and a sample session of three misses. That `correct`, `correctionItems` and `correctionCap` give the screen these states is for the tests of the app.
- A comparison with another pair of muscles than the pictured one, and the second muscle on the screenshot in the narrow layout.
- That the list of results follows the window when the window is resized while the list is open (the prototype does it, and no check resizes).
- That a screen reader announces a verdict, a note on the stage or "cannot be seen".
- Focus rings outside the Today screen, forced colours, and that nothing depends on hover.
- The keys on a Russian keyboard layout. The prototype maps them (`т` for N, `з` for P and so on), and no check presses them.
- The fallback under 960 px beyond the five screens, and phones.

## What the prototype only pretends

- **The model.** The pictures are Blender renders of the Z-Anatomy model from four sides. The camera is a 2D move over them. The real stage is three.js with the lights and materials in `docs/DESIGN.md`.
- **Muscles.** Only the biceps brachii muscle has pictures, and the brachialis muscle has them for the comparison. Any other muscle opens with its real names, the model at rest and a note that the prototype has no picture of it. Questions always ask the biceps brachii muscle.
- **The checker.** A small stand-in knows every name in the records, "M." for "Musculus", and when a typed word is a part of the asked name. The app uses `src/lib/answers`.
- **The session.** Started from Today, it stands at question 17 of 18, so that two answers lead to its corrections. It has three misses to correct, whatever was answered, and the day starts with no attempt used. The counts, the missed muscles and the coming week are samples and are marked as such. The address can set the place: `n`, `fix` (misses left to correct), `tries` (attempts used today), `answered` and `over`.
- **Facts.** Every fact row says "To come". Do not copy any of it as content.
- **Zoom.** The hint mentions the wheel and a pinch, which only the live stage has.

## What the live Atlas screen must follow

The live screen (#42, branch `issue-7-viewer`, read at commit `3e3c17b1`) and the prototype agree on framing, the free area, the shade, the pin line, the title that breaks only at a space or after a hyphen, the two limits of the camera distance (0.7 m for automatic framing, 0.12 m for the learner's zoom), the brand mark, the keys `N` and `P` with their hints, and the words "no 3D shape" in the search list. These differ, and the design is meant:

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
- A comparison whose second muscle lies in another limb, or outside the picture at the scale of the asked muscle.
- Phones.

## Still weak

- At 1024x768 the two limbs of a comparison are small (the asked muscle has 20% of the stage height, the second one less), and their cards take the top of the stage, close to "End". The second muscle stands only a few px from the dark band of the view controls there.
- In a window under 900 px high the page of a muscle, the feedback and the end of a session can be longer than the window. The solid button stays on the first screen, and the rest scrolls under the notices.
- Under 760 px of height the hint about turning is dropped.
- The origin of "m." and of *musculus* in the logo notes is sourced from Wiktionary only.
