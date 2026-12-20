// Checks every prototype page in every state and both languages, and takes its picture at desktop
// and phone size.
// Run from the repository root: node docs/design/capture.mjs [filter]
// The filter is any part of a picture name, for example "feedback" or "--en--phone". With a filter
// the old pictures stay and the keyboard routes are not walked. The filter "keyboard" walks only
// the keyboard routes.
//
// The script fails when:
// - the pages and states on disk differ from the list written below;
// - a page scrolls sideways, logs an error, or asks for a file outside this folder;
// - axe finds an accessibility violation;
// - a pin, a label, a card or a control leaves its stage, or two of them overlap, at any width below;
// - a link to another prototype page loses the language, names a state or an anchor that does not
//   exist, or leaves the muscle that the page is about;
// - a fact has neither a source marker nor a "not a fact" mark;
// - on a phone, a control is under 44px, a source marker is under 24px, or the reading order
//   differs from the order on the screen;
// - a keyboard route in the list at the end does not work.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "screenshots");
const home = `${pathToFileURL(here).href}/`;
const filter = process.argv[2] ?? "";

// The pages and states that issue 4 has to show. This list is the requirement: a page or a state
// that is missing from the files, or present there and missing here, fails the run.
const REQUIRED = {
  "index.html": [""],
  "viewer.html": ["ready", "loading", "empty", "error", "noshape", "gaps"],
  "muscle.html": ["ready", "noshape", "long"],
  "question.html": [
    "ready",
    "invalid",
    "loading",
    "error",
    "noshape",
    "nomodel",
  ],
  "feedback.html": [
    "right",
    "wrong",
    "partly",
    "skipped",
    "unknown",
    "noshape-right",
    "noshape-wrong",
    "noshape-skipped",
    "noshape-unknown",
    "nomodel-right",
    "nomodel-wrong",
    "nomodel-skipped",
    "nomodel-unknown",
  ],
  "session-end.html": ["done", "empty"],
  "states.html": ["normal", "protan", "deutan", "tritan"],
};

// On a phone the muscle list of the atlas is a screen of its own. These states are pictured with
// the list closed, open, or both.
const PHONE_LIST = {
  ready: [false, true],
  empty: [true],
  gaps: [true],
};

// The colour-vision filters matter for colour, not for layout: one size is enough.
const DESKTOP_ONLY = ["protan", "deutan", "tritan"];

// Widths at which the stage is measured, besides the two that are pictured.
const WIDTHS = [
  [1280, 800],
  [1100, 800],
  [1024, 768],
  [834, 1112],
  [768, 1024],
];

// Where there is room for whole labels, the labels must be whole. "names" means every pin on the
// stage shows its names, "marks" that the pins fell back to the mark alone.
const WHOLE_LABELS = {
  "viewer.html ready": [1440, 1280, 1100, 1024, 834, 768],
  "feedback.html right": [1440, 1280, 1100, 1024, 834],
  "feedback.html wrong": [1440, 1280, 1100, 1024, 834],
};

// A page about the muscle without a shape, or a session that went on in text, keeps that in
// its links: [page, state on this page] gives the state that links to each other page must carry.
const KEEPS = {
  "viewer.html noshape": { muscle: ["noshape"], question: ["noshape"] },
  "viewer.html gaps": { muscle: ["noshape"], question: ["noshape"] },
  "muscle.html noshape": {
    viewer: ["noshape", "gaps"],
    question: ["noshape"],
  },
  "question.html noshape": {
    viewer: ["gaps"],
    muscle: ["noshape"],
    feedback: ["noshape-skipped"],
  },
  "question.html nomodel": { feedback: ["nomodel-skipped"] },
  "feedback.html noshape-right": {
    viewer: ["gaps"],
    muscle: ["noshape"],
    question: ["noshape"],
  },
  "feedback.html noshape-wrong": {
    viewer: ["gaps"],
    muscle: ["noshape"],
    question: ["noshape"],
  },
  "feedback.html noshape-skipped": {
    viewer: ["gaps"],
    muscle: ["noshape"],
    question: ["noshape"],
  },
  "feedback.html noshape-unknown": {
    viewer: ["gaps"],
    muscle: ["noshape"],
    question: ["noshape"],
  },
  "feedback.html nomodel-right": { question: ["nomodel"] },
  "feedback.html nomodel-wrong": { question: ["nomodel"] },
  "feedback.html nomodel-skipped": { question: ["nomodel"] },
  "feedback.html nomodel-unknown": { question: ["nomodel"] },
};

const sizes = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  // 1.5 keeps phone text sharp enough to judge and the files small.
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1.5,
    isMobile: true,
    hasTouch: true,
  },
};

// The pictures are stored with a reduced palette, about a quarter of the size. The project does not
// depend on sharp itself, so the script borrows the copy that Astro installs and goes without it,
// with larger files, if that copy is missing.
let sharp;
try {
  sharp = createRequire(import.meta.resolve("astro/package.json"))("sharp");
} catch {
  console.warn("sharp was not found: the pictures stay at full size");
}

const problems = [];

// ---------- 1. The written list against the files ----------

const sources = {};
for (const file of (await readdir(here)).filter((name) =>
  name.endsWith(".html"),
)) {
  sources[file] = await readFile(join(here, file), "utf8");
}
for (const file of Object.keys(sources)) {
  if (!REQUIRED[file]) problems.push(`${file}: a page that is not on the list`);
}
for (const [file, states] of Object.entries(REQUIRED)) {
  if (!sources[file]) {
    problems.push(`${file}: a required page is missing`);
    continue;
  }
  const found = /data-states="([^"]*)"/.exec(sources[file])?.[1].split(" ") ?? [
    "",
  ];
  for (const state of states) {
    if (!found.includes(state))
      problems.push(`${file}: the required state "${state}" is missing`);
  }
  for (const state of found) {
    if (!states.includes(state))
      problems.push(`${file}: the state "${state}" is not on the list`);
  }
}
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}

const pages = Object.entries(REQUIRED).flatMap(([file, states]) =>
  states.map((state) => ({ file, state })),
);

// ---------- 2. Checks that run inside a page ----------

// A pin, a label, a card or a control that leaves the stage is cut off, because the stage clips.
function measureStages() {
  const shown = (el) => el.getClientRects().length > 0;
  const name = (el) =>
    `${el.className.toString().split(" ")[0]} "${el.textContent.trim().replace(/\s+/g, " ").slice(0, 30)}"`;
  const found = [];
  const modes = [];
  for (const stage of document.querySelectorAll(".stage")) {
    if (!shown(stage)) continue;
    if (stage.dataset.pins) modes.push(stage.dataset.pins);
    const frame = stage.getBoundingClientRect();
    const parts = [
      ...stage.querySelectorAll(
        ".pin__dot, .pin__lead, .pin__label, .stage-card, .stage__flag, .stage__top > *, .stage__bottom > *, .proto-tag",
      ),
    ].filter(shown);
    for (const el of parts) {
      const r = el.getBoundingClientRect();
      const over = Math.max(
        frame.left - r.left,
        r.right - frame.right,
        frame.top - r.top,
        r.bottom - frame.bottom,
      );
      if (over > 0.5)
        found.push(`${name(el)} leaves the stage by ${Math.round(over)}px`);
    }
    const labels = [...stage.querySelectorAll(".pin__label")].filter(shown);
    const fixed = [
      ...stage.querySelectorAll(
        ".stage__top > *, .stage__bottom > *, .stage__flag, .stage-card",
      ),
    ].filter(shown);
    for (const [i, a] of labels.entries()) {
      for (const b of [...labels.slice(i + 1), ...fixed]) {
        const p = a.getBoundingClientRect();
        const q = b.getBoundingClientRect();
        if (
          p.left < q.right &&
          q.left < p.right &&
          p.top < q.bottom &&
          q.top < p.bottom
        )
          found.push(`${name(a)} overlaps ${name(b)}`);
      }
    }
  }
  const wide =
    document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (wide > 0) found.push(`scrolls sideways by ${wide}px`);
  return { found, modes };
}

// Every link, with the place it points to, and every fact, with its marker or the lack of one.
function readPage() {
  const shown = (el) => el.getClientRects().length > 0;
  const links = [...document.querySelectorAll("a[href]")]
    .filter(shown)
    .map((a) => ({
      href: a.getAttribute("href"),
      resolved: a.href,
      text: a.textContent.trim().replace(/\s+/g, " ").slice(0, 40),
      main: Boolean(a.closest("main")),
    }));
  const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
  const facts = [
    ...document.querySelectorAll(
      ".facts dd, details > p.note, .compare > p.note:not(.note--next), .muscle__body .section > p:not(.soft)",
    ),
  ]
    .filter(shown)
    .filter((el) => !el.querySelector(".src, .proto-mark, .fact-gap"))
    .map((el) => el.textContent.trim().slice(0, 60));
  return { links, ids, facts };
}

// On a phone: sizes of the things a finger hits, and reading order against the screen.
function measurePhone() {
  const shown = (el) => el.getClientRects().length > 0;
  const name = (el) =>
    `${el.tagName.toLowerCase()}.${el.className.toString().split(" ")[0]} "${(el.textContent || el.id).trim().replace(/\s+/g, " ").slice(0, 30)}"`;
  const found = [];
  const controls = [
    ...document.querySelectorAll(
      "main .btn, main .link-row, .mrow, .tabbar a, .seg__item, main .input, main summary, .lang a, .shell .btn, .brand, .crumbs a, .plain-list a",
    ),
  ].filter(shown);
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    if (r.height < 43.5)
      found.push(`${name(el)} is ${Math.round(r.height)}px high, under 44px`);
  }
  for (const el of [...document.querySelectorAll(".src")].filter(shown)) {
    const r = el.getBoundingClientRect();
    if (r.height < 23.5 || r.width < 23.5)
      found.push(
        `${name(el)} is ${Math.round(r.width)}x${Math.round(r.height)}px, under 24px`,
      );
  }
  // Tab follows the order of the source, so the source order must be the order on the screen.
  // The docked action, the tab bar and the prototype strip are fixed to the screen and left out.
  if (document.querySelector('[tabindex]:not([tabindex="0"], [tabindex="-1"])'))
    found.push("a positive tabindex changes the reading order");
  const stops = [
    ...document.querySelectorAll(
      "a[href], button:not([disabled]), input:not([disabled], [type=hidden]), select, summary",
    ),
  ]
    .filter(shown)
    .filter(
      (el) => !el.closest(".tabbar, .proto, .task__dock, .skip, .skip-link"),
    )
    .filter((el) => el.type !== "radio" || el.checked);
  for (const [i, el] of stops.entries()) {
    if (i === 0) continue;
    const before = stops[i - 1];
    const a = before.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const above = b.bottom <= a.top + 1;
    const sameRowLeft =
      b.top < a.bottom && a.top < b.bottom && b.right <= a.left + 1;
    if (above || sameRowLeft)
      found.push(`${name(el)} comes after ${name(before)} but sits before it`);
  }
  return found;
}

const nextFrame = () =>
  new Promise((done) =>
    requestAnimationFrame(() => requestAnimationFrame(done)),
  );

// ---------- 3. Every page, state, language and size ----------

const browser = await chromium.launch();
if (!filter) await rm(out, { recursive: true, force: true });
const pinModes = {};

function watch(page, note) {
  page.on("console", (m) => m.type() === "error" && note(m.text()));
  page.on("pageerror", (error) => note(String(error)));
  page.on("requestfailed", (r) => note(`failed request ${r.url()}`));
  page.on("request", (r) => {
    const url = r.url();
    if (!url.startsWith(home) && !url.startsWith("data:"))
      note(`request outside the prototype folder: ${url}`);
  });
}

function address(file, lang, state, hash = "") {
  const url = pathToFileURL(join(here, file));
  url.search = new URLSearchParams({ lang, ...(state && { state }) });
  url.hash = hash;
  return url.href;
}

function checkLinks({ links, ids }, file, state, lang, note) {
  const keeps = KEEPS[`${file} ${state}`] ?? {};
  for (const link of links) {
    if (link.href.startsWith("#")) {
      if (!ids.includes(link.href.slice(1)))
        note(`"${link.text}" points to ${link.href}, which is not on the page`);
      continue;
    }
    if (link.href.startsWith("?")) continue;
    const url = new URL(link.resolved);
    const target = url.pathname.split("/").pop();
    if (!url.href.startsWith(home) || !REQUIRED[target]) {
      note(`"${link.text}" leaves the prototype: ${link.href}`);
      continue;
    }
    if (url.searchParams.get("lang") !== lang)
      note(`"${link.text}" loses the language: ${link.href}`);
    const to = url.searchParams.get("state");
    if (to && !REQUIRED[target].includes(to))
      note(`"${link.text}" names the state "${to}", which ${target} lacks`);
    if (url.hash && !sources[target].includes(`id="${url.hash.slice(1)}"`))
      note(`"${link.text}" names ${url.hash}, which ${target} lacks`);
    const must = keeps[target.replace(".html", "")];
    if (link.main && must && !must.includes(to ?? ""))
      note(
        `"${link.text}" leaves the muscle of this page: ${link.href}, expected state ${must.join(" or ")}`,
      );
  }
}

for (const [size, options] of Object.entries(sizes)) {
  const context = await browser.newContext({
    ...options,
    reducedMotion: "reduce",
  });
  for (const { file, state } of pages) {
    if (size === "phone" && DESKTOP_ONLY.includes(state)) continue;
    const lists =
      size === "phone" && file === "viewer.html"
        ? (PHONE_LIST[state] ?? [false])
        : [false];
    for (const list of lists) {
      for (const lang of ["ru", "en"]) {
        const name = [
          file.replace(".html", ""),
          state && (list ? `${state}-list` : state),
          lang,
          size,
        ]
          .filter(Boolean)
          .join("--");
        if (!name.includes(filter)) continue;

        const page = await context.newPage();
        const note = (text) => problems.push(`${name}: ${text}`);
        watch(page, note);
        await page.goto(address(file, lang, state, list ? "list" : ""));
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(nextFrame);

        const stage = await page.evaluate(measureStages);
        for (const text of stage.found) note(text);
        const key = `${file} ${state}`;
        const width = options.viewport.width;
        pinModes[key] ??= {};
        pinModes[key][lang] ??= {};
        if (stage.modes.length > 0)
          pinModes[key][lang][width] = stage.modes.join("+");

        const read = await page.evaluate(readPage);
        checkLinks(read, file, state, lang, note);
        for (const fact of read.facts)
          note(
            `a fact without a source marker or a "not a fact" mark: ${fact}`,
          );

        if (size === "phone") {
          for (const text of await page.evaluate(measurePhone)) note(text);
        }

        // axe would read the style sheets with a request that a file: page refuses.
        const axe = await new AxeBuilder({ page })
          .options({ preload: false })
          .withTags([
            "wcag2a",
            "wcag2aa",
            "wcag21a",
            "wcag21aa",
            "wcag22aa",
            "best-practice",
          ])
          .analyze();
        for (const v of axe.violations)
          note(
            `axe ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
          );

        // A phone picture shows the whole page. Parts sized from the screen height keep the size
        // they have on a real phone, and the fixed tab bar lands at the bottom of the picture.
        if (size === "phone") {
          const height = await page.evaluate(() => {
            for (const el of document.querySelectorAll(".stage, .detail")) {
              el.style.height = `${el.getBoundingClientRect().height}px`;
              el.style.maxHeight = "none";
            }
            return document.documentElement.scrollHeight;
          });
          await page.setViewportSize({
            width: options.viewport.width,
            height: Math.max(height, options.viewport.height),
          });
        }
        const app = await page.evaluate(() =>
          document.body.classList.contains("app"),
        );
        const shot = await page.screenshot({
          fullPage: size === "phone" || !app,
        });
        const small = sharp
          ? await sharp(shot)
              .png({ palette: true, quality: 70, effort: 10, dither: 0 })
              .toBuffer()
          : shot;
        await mkdir(out, { recursive: true });
        await writeFile(join(out, `${name}.png`), small);

        // The widths between the two pictures: the stage is measured, no picture is kept.
        if (size === "desktop") {
          for (const [w, h] of WIDTHS) {
            await page.setViewportSize({ width: w, height: h });
            await page.evaluate(nextFrame);
            const at = await page.evaluate(measureStages);
            for (const text of at.found) note(`at ${w}px: ${text}`);
            if (at.modes.length > 0)
              pinModes[key][lang][w] = at.modes.join("+");
          }
        }
        await page.close();
        console.log(name);
      }
    }
  }
  await context.close();
}

// Whole labels where the list above says there is room for them.
for (const [key, widths] of Object.entries(WHOLE_LABELS)) {
  for (const [lang, modes] of Object.entries(pinModes[key] ?? {})) {
    for (const width of widths) {
      if (modes[width] && modes[width] !== "names")
        problems.push(
          `${key} ${lang}: at ${width}px the pins show marks only, and whole labels are required`,
        );
    }
  }
}

// ---------- 4. Keyboard routes ----------

async function keyboard(lang) {
  const context = await browser.newContext({
    ...sizes.desktop,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const note = (text) => problems.push(`keyboard ${lang}: ${text}`);
  watch(page, note);
  const expect = (ok, text) => ok || note(text);
  const at = () => {
    const url = new URL(page.url());
    return `${url.pathname.split("/").pop()} ${url.searchParams.get("state") ?? ""} ${url.searchParams.get("lang")}`;
  };
  const open = async (file, state) => {
    await page.goto(address(file, lang, state));
    await page.evaluate(() => document.fonts.ready);
  };
  const visible = (selector) =>
    page.evaluate(
      (s) =>
        [...document.querySelectorAll(s)].filter(
          (el) => el.getClientRects().length > 0,
        ).length,
      selector,
    );
  // Presses a key that should open another page, and waits for that page.
  const leave = async (key, file) => {
    try {
      await Promise.all([
        page.waitForURL((url) => url.pathname.endsWith(file), {
          timeout: 5000,
        }),
        page.keyboard.press(key),
      ]);
      await page.evaluate(() => document.fonts.ready);
    } catch {
      note(`${key} did not open ${file}, the page is still ${at()}`);
    }
  };
  const answer = async (state, text) => {
    await open("question.html", state);
    await page.focus("#answer");
    await page.keyboard.type(text);
    await leave("Enter", "feedback.html");
  };

  // Enter in the answer field checks the answer. The verdict page keeps the text as typed.
  await answer("ready", "Плечевая  мышца");
  expect(at() === `feedback.html wrong ${lang}`, `a named muscle: ${at()}`);
  expect(
    (await page.textContent(".said__answer:not([hidden] *)")) ===
      "Плечевая  мышца",
    "the typed answer is not shown as typed",
  );
  expect(
    (await visible(".pin--wrong-state")) === 1,
    "a named muscle has no pin B",
  );

  // Text that names no muscle: no second pin and no comparison, and the text is kept.
  await answer("ready", "qwerty");
  expect(at() === `feedback.html unknown ${lang}`, `unknown text: ${at()}`);
  expect(
    (await visible(".pin--wrong-state, .compare")) === 0,
    "unknown text still shows a second muscle",
  );
  expect(
    (await page.textContent(".said__answer:not([hidden] *)")) === "qwerty",
    "unknown text is not shown as typed",
  );

  // After the check the focus is on "Next", and Enter goes on.
  expect(
    await page.evaluate(() => document.activeElement.matches("[data-enter]")),
    "after the check the focus is not on Next",
  );
  await leave("Enter", "question.html");
  expect(at() === `question.html  ${lang}`, `Enter on feedback: ${at()}`);

  // Enter with nothing typed stays on the page and says why.
  await page.focus("#answer");
  await page.keyboard.press("Enter");
  expect(at() === `question.html  ${lang}`, "an empty answer left the page");
  expect(
    await page.evaluate(
      () =>
        document.activeElement.getAttribute("aria-invalid") === "true" &&
        !document.querySelector("#answer-error").hidden,
    ),
    "an empty answer shows no message",
  );

  // "I don't know", reached with Tab: no answer is put in the learner's mouth.
  await page.keyboard.press("Tab");
  for (let i = 0; i < 12; i++) {
    const href = await page.evaluate(
      () => document.activeElement.getAttribute("href") ?? "",
    );
    if (href.includes("skipped")) break;
    await page.keyboard.press("Tab");
  }
  await leave("Enter", "feedback.html");
  expect(at() === `feedback.html skipped ${lang}`, `"I don't know": ${at()}`);
  expect(
    (await visible(".pin--wrong-state, .compare, .said__answer")) === 0,
    '"I don\'t know" still shows an answer or a second muscle',
  );

  // Text questions: the styloglossus question and the session without the model.
  await answer("noshape", "M. hyoglossus");
  expect(at() === `feedback.html noshape-wrong ${lang}`, `text: ${at()}`);
  expect((await visible(".figure")) === 0, "a text answer shows a figure");
  await answer("nomodel", "musculus biceps brachii");
  expect(at() === `feedback.html nomodel-right ${lang}`, `no model: ${at()}`);

  // Session end: Enter is "Done".
  await open("session-end.html", "done");
  await leave("Enter", "viewer.html");
  expect(at() === `viewer.html  ${lang}`, `Enter on session end: ${at()}`);

  // Atlas: "/" goes to the search, Down and Up walk the list, Escape clears, Enter opens.
  await page.keyboard.press("/");
  expect(
    await page.evaluate(() => document.activeElement.id === "search"),
    '"/" does not reach the search',
  );
  await page.keyboard.type("abc");
  await page.keyboard.press("Escape");
  expect(
    (await page.inputValue("#search")) === "",
    "Escape does not clear the search",
  );
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  expect(
    await page.evaluate(
      () =>
        document.activeElement ===
        [...document.querySelectorAll(".mrow")].find(
          (el) => el.getClientRects().length > 0,
        ),
    ),
    "Down, Down, Up does not land on the first muscle",
  );
  await leave("Enter", "muscle.html");
  expect(at() === `muscle.html  ${lang}`, `Enter on a list row: ${at()}`);

  // The standard view is a radio group: the arrow keys change it.
  await open("viewer.html", "ready");
  await page.focus(".seg__input:checked");
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(
      () =>
        [...document.querySelectorAll(".seg__input")].findIndex(
          (el) => el.checked,
        ) === 1,
    ),
    "the right arrow does not change the standard view",
  );

  // The first Tab on a page shows "Skip to content".
  await open("muscle.html", "ready");
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(
      () =>
        document.activeElement.getAttribute("href") === "#main" &&
        document.activeElement.getBoundingClientRect().top >= 0,
    ),
    'the first Tab does not show "Skip to content"',
  );
  await context.close();
}

if (!filter || filter === "keyboard") {
  for (const lang of ["ru", "en"]) {
    try {
      await keyboard(lang);
    } catch (error) {
      problems.push(`keyboard ${lang}: ${String(error).split("\n")[0]}`);
    }
  }
  console.log("keyboard routes: ru, en");
}
await browser.close();

// Which stages show whole labels at which width. "names+marks" would be two stages on one page.
console.log("\nPin labels by width (names = whole labels, marks = mark only):");
for (const [key, langs] of Object.entries(pinModes)) {
  for (const [lang, modes] of Object.entries(langs)) {
    const line = Object.entries(modes)
      .sort((a, b) => b[0] - a[0])
      .map(([width, mode]) => `${width} ${mode}`)
      .join(", ");
    console.log(`  ${key} ${lang}: ${line}`);
  }
}

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n${problems.join("\n")}`);
  process.exit(1);
}
