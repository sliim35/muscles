# The Atlas screen: explore the shoulder and arm in 3D (issue 7)

The first live 3D screen, in Russian and English. It loads the files of issue 6 (muscles, bones, trunk bones) and lets a learner choose a muscle by clicking, tapping or searching, and look at it from four sides. The look follows `docs/DESIGN.md` and the Designer's stage prototype; this file records only what the code decides.

The acceptance lines of the issue and their checks:

1. 50 scripted clicks on known points select the expected muscle 50 times. `pnpm test:e2e -g "select"`.
2. Picking a muscle from the searchable list by keyboard highlights it and announces its name. `-g "keyboard"`.
3. Front, back, side and reset views work without free rotation. `-g "views"`.
4. The phone limits of research 03, section 7.4. **Postponed by the owner, not dropped.** Supported sizes for this issue are from 1024 px wide up: 1024x768, 1180x820 and 1366x1024 (tablets held sideways: touch, no hover), 1440x900 and 1920x1080. Under 960 px the layout falls back to the stage on top and the text below; it serves a desktop zoomed to 200% and is not tuned. No new phone tests are written; the phone tests of language, canvas and files keep running.

## Files

| File | What it does |
| --- | --- |
| `src/components/viewer/Viewer.tsx` | The React island: header, search, stage, view controls, text panel. Decides selection, hidden set, isolate and view. Persists across page changes (`transition:persist`) |
| `src/components/viewer/stage.ts` | Plain three.js: loads the manifest's files, light rig, camera moves, picking, outline, fading of what stands in front |
| `src/components/viewer/framing.ts` | Camera distance and angle helpers (unit tested) |
| `src/components/viewer/data.ts` | Search, next/previous, short Latin name, the rule that only `reviewed` areas may be drawn (unit tested) |
| `src/components/viewer/atlas.css` | The look, adapted from the Designer's `stage.css` |
| `src/layouts/atlas-data.ts` | Builds the muscle list at build time from `muscles.json` and the manifest. No ID is typed by hand |
| `public/fonts/` | Onest and Source Serif 4 italic, from the Designer's prototype, with the OFL texts |

## Decisions

- **Manifest only.** Every mesh, muscle, file name and coverage comes from `public/models/manifest.json`. The attachment layer is not loaded or drawn; an area that is not `reviewed` is never shown (`reviewedAreas`).
- **Light.** One rig of four lights (hemisphere, key, warm rim, fill) turns with the camera, so the model is lit the same from every side. AgX tone mapping, a room of four light panels as reflections (no image file), one shadow-casting key light. Values are in `DESIGN.md`.
- **Camera.** `OrbitControls` with damping, frames on demand. After a drag the view glides for the same time on a slow and on a fast computer (`glideShare`; the share per frame follows the length of the frame, down to 10 frames per second). A chosen muscle, a view or Reset moves the camera by exponential damping (`MathUtils.damp`, step capped at 0.1 s); any touch of the controls cancels the move. `prefers-reduced-motion` jumps at once. The four views are the azimuths front 0, left +90, back 180, right -90 degrees.
- **Chosen without colour.** The chosen muscle has the brightest, reddest material plus a little self-light, the others a dark neutral, and a thin coral outline (a back-face hull pushed along normals in screen space). Measured on rendered canvas pixels, the chosen muscle is at least 3:1 brighter by mean luminance than the tissue 8 to 12 px beside it (pixels on the edge are often the muscle itself or its outline), also with protanopia and deuteranopia simulated (Machado, Oliveira and Fernandes 2009). The test `chosen without colour` measures it for 14 muscles. The first values of the dim and bone colours failed (1.4 to 2.9:1) and were darkened; `DESIGN.md` should take the colours from `stage.ts`.
- **A muscle that is hidden from the current side.** When a muscle is chosen, the stage counts, from the loaded geometry, how much of it each of the four views shows (64 sample points, a ray from each view along the surface normal; once per muscle). The current view is kept if it shows at least 90% of the best one. Otherwise the best view is chosen and the radio follows. If no view shows a muscle (score under 8%), what stands in front of it from the best side is drawn faint. Ribs and vertebrae in front of the chosen muscle fade to 10% by themselves.
- **The pin** is one 3D point on the muscle that is only projected while the camera moves: no search runs during a move or a drag, also when the learner pauses with the button down. When the view is let go and has stood still for 120 ms, the scene is drawn once into a picture half the size of the stage with a flat colour for each mesh (faded ribs and faint covers left out), and the pixels are read back. The pixels of the chosen muscle are what the learner can see; of those with a margin of 4, 2, 1 and 0 pixels around them, the one nearest to the middle of the visible ones takes the dot, and one ray turns it into a point of the model. If no pixel of the muscle is visible, the pin is an open ring at the middle of its box (`data-behind`). A muscle without a shape has no pin. The first version cast about 2500 rays on every frame and needed 28 s to settle; the test `speed` counts the searches (zero for the pin during a drag, exactly one when the view comes to rest, at most six after a change of muscle and a change of view together; every change of what is visible starts a new one) and the visits of the fade loop (none while nothing fades) so that it cannot come back, whatever the speed of the computer.
- **The fade of ribs** casts nine rays for each pass, at most one pass in 250 ms, and keeps the last result between passes.
- **Speed, measured** (dev build, headless Chromium on the Mac's graphics chip through ANGLE Metal, 1440x900, other jobs running, so these are upper values): script time of a frame while the camera moves 0.1 ms median, 6.6 to 15 ms at most (the frame in which the search for the pin runs); the search itself 5 to 15 ms (74 ms before the shader of the id picture was warmed up after loading); a muscle chosen and settled in about 1.1 s with the 400 ms wait of the script included. These are measurements taken by hand, not limits: no test enforces a script time, because it depends on the computer. On the software renderer used by the tests the search takes 30 to 330 ms, and nothing depends on it.
- **Framing.** The aim is that a chosen muscle fills 44% of the stage height (by the projected vertices of the muscle, `fitDistance`), never closer than 0.7 m, and a long one is held to the width of the free area. The test checks only that the projected bounding box of every muscle with a shape, in the view chosen for it, is between 8% and 60% of the stage height; it does not check 44%. and stands in the free area to the right of the text column (`setViewOffset`). The canvas is masked at both sides, so the model fades out before the text column and before the view controls.
- **The name card** stands 12 px clear of the text column, the view controls and the edge of the stage. It goes to the right of the dot, or to the left when only that side has room. Where neither side holds the full line (40 to 150 px), the line gets shorter, down to 24 px. Where no side holds the card at all, it rides above the view controls. Because the place follows from measured sizes, `prefers-reduced-motion` switches transitions off completely: even a very short one makes the page report the old size.
- **Titles** never break a word: the size follows the longest word of the name. The key hints N and P on the two buttons are hidden on touch screens and from screen readers.
- **Page changes.** The viewer stays alive and draws its text a moment after the new page is there. `data-page` on the `html` element hides the text of the atlas at once, so two titles never stand together.
- **Picking.** A click or tap counts when it moves less than 6 px and lasts under 600 ms. Only visible meshes are tested (the raycaster ignores `visible`, so a list is built).
- **Keys** use `e.code`, so they work on the Russian layout: `/` search, `1`-`4` views, `R` reset, `Esc` whole region, `N`/`P` next/previous, `H` hide, `I` only this muscle. None of them is the only way: every one has a button.
- **Search** is an ARIA combobox. It matches word starts of the Russian, English and Latin names. After choosing, focus moves to the heading and a polite live region announces the name.
- **Coverage.** A muscle with `coverage` `partial` shows one calm line with the manifest's reason code (`part-withheld`, `parts-missing-in-model`, `stops-short-of-insertion`) in both languages; a code the locale does not know shows a neutral line. A `missing` muscle says it has no 3D shape yet. No anatomy fact is written here: origin, insertion, action, innervation and blood supply say "appear after they are checked against sources".
- **Notices** always shown: checked by AI and not by a medical professional, a report-an-error link, and the model credit linked to the credits page.
- **Loading.** Dark stage first, canvas fades in once shaders are compiled (`compileAsync`). Pixel ratio capped at 2.

## Tests

Playwright tests come first. `tests/atlas.spec.ts` (desktop only) holds the three acceptance checks and the rest: the 50 clicks use the test's own three.js and the app's camera matrices, so the app's picking is not what is checked; the pin lies on its muscle for every muscle with a shape; the name card of every muscle is clear of the column, the controls and the header, also with the long Russian names; no word of any title is split, in both languages at five widths (measured without loading the model); text contrast over the live canvas stays at 4.5:1 from 1024 to 1920 px wide; targets are 44 px; touch on a tablet held sideways (tap, one finger turns, two zoom); partial lines; axe on a chosen muscle. `tests/canvas.spec.ts` compares pictures of the canvas alone, without the words over it, and allows a restored camera a rounding difference of a billionth of a metre. `tests/icons.spec.ts` checks the icon links of every page. `scripts/tests/viewer.test.mjs` tests search, stepping, framing, the glide and the reviewed-area rule, and that the stage's own `filesToLoad` leaves out the attachment file of the real manifest; `viewer-pick.test.mjs` and `viewer-state.test.mjs` test the picking rules and the rules of choosing. `tests/loading.spec.ts` holds back or refuses model files to test failing, retrying, choosing while loading and search on other pages.

**Honest limit of the 50 clicks.** About 22 muscles can be hit by a plain click from the four views, because deep muscles lie under others. The test gathers 50 points on at least 20 distinct muscles. The rest are chosen by list, hide or isolate.

## Differences from the Designer's prototype

No poster image; no region select (one region); no "Test yourself" (a later issue); only the navigation the app has (Atlas, About); the Latin name in the label is shortened to "m." or "mm." for the card; the card uses the `stage-lift` colour; the fonts are copied from the prototype.

## Gaps

- Fonts (all under the SIL Open Font License 1.1; the licence texts are in `public/fonts/`):
  - Onest, version 2.001 (name table of the files), authors "The Onest Project Authors", upstream https://github.com/simpals/onest. The four files `onest-wght-{cyrillic-ext,cyrillic,latin-ext,latin}.woff2` are the files `onest-<subset>-wght-normal.woff2` of the npm package `@fontsource-variable/onest` 5.3.2 (https://www.npmjs.com/package/@fontsource-variable/onest), copied byte for byte. Variable weight 100 to 900.
  - Source Serif 4 italic, version 4.004 (name table of the file), Adobe, with Reserved Font Name "Source", upstream https://github.com/adobe-fonts/source-serif. The file `source-serif-4-italic-opsz-wght-latin.woff2` is `source-serif-4-latin-opsz-italic.woff2` of the npm package `@fontsource-variable/source-serif-4` 5.3.2, copied byte for byte. Variable weight 200 to 900 and optical size 8 to 60. Its licence text is that of the upstream release 4.005R (the same licence; the copyright line names Adobe and the reserved name).
  - There is no subset command of ours: the subsets (latin, latin-ext, cyrillic, cyrillic-ext) are those of the Fontsource package, whose ranges are in its `unicode.json`. The earlier files of the prototype could not be traced to a source, so they were replaced by these; the versions and axes are the same, so the look is the same.
- The model is not checked by an anatomist, and the screen says so.
- The report-an-error link points to the repository's issue form; the owner decides where reports should go.
- The owner's phone check (acceptance line 4) is postponed.

## Rules of choosing (repair 1)

- All rules of selection, hiding, isolating, views and the announcements live in one pure function, `src/components/viewer/state.ts`, with unit tests (`scripts/tests/viewer-state.test.mjs`). Buttons and keys both call it.
- H on an isolated muscle leaves isolation and hides it. Escape goes to the whole region and ends isolation; hidden muscles stay hidden. Choosing a muscle shows it. "Show all" appears whenever something is hidden or isolated. Hiding the chosen muscle ends the faint drawing of what covers it.
- A named view is cleared only by a real turn of the camera, not by a press; choosing a muscle or Escape keeps the named side as the goal.
- Keyboard zoom: + and - by key code (also on the number pad), and two buttons in the view controls of at least 44 px; the limits are those of the controls (0.12 to 4).
- A click picks only with the primary button, only when the pointer stayed within 6 px for the whole press, only in front of the near plane and not in the faded edges of the mask.
- The search on About and Credits opens the Atlas with the muscle, in the same language, and the focus goes to its title. View controls, hide, isolate and their keys exist only in the Atlas.
- Without JavaScript every page keeps the navigation, the language links, its text, the AI-review notice and the credits; with JavaScript these are not in the page twice.
- A failed load ends the attempt at its first failure, late progress is ignored, and a discarded stage frees its lights, groups, materials, targets and timers.
- The glide takes the same time at any frame rate (the share per frame follows the elapsed time); a frame of no length takes nothing; the motion preference is read at every frame.
- The name card keeps one safe area of 12 px on every side (header, text column, view controls, window edge); a lifted card stays joined to its dot by a line along its edge.
