// Checks the stage prototype and takes its pictures.
// Run from the repository root: node docs/design/stage/capture.mjs [filter]
// The filter is any part of a picture name, for example "explore" or "--en--tablet". With a filter
// the self-test, the keyboard walk and the motion check are skipped.
//
// Every screen and state is opened in both languages at eight sizes from 1024 px wide: desktops,
// small windows, and tablets held sideways with touch. Phones are postponed and are not opened.
// The five screens are also opened once as a desktop zoomed to 200%, which gets the narrow layout.
//
// What this command checks, and so what the spec may claim (docs/specs/4-interface.md, "Checks").
// What a screen must show is worked out here from what was asked for (the screen, the record, the
// view, the language and the place in the session), from the records and from the measurements of
// the stills, and never from what the page drew: expected() below.
//  1. names.js is the same as the records: no name is typed by hand.
//  2. No page logs an error, asks for a file it cannot get, or scrolls sideways; axe finds nothing.
//  3. Text is at least 14 px, stays on the screen, and has 4.5:1 against the pixels really behind it,
//     large text too. The line of the empty answer field has 3:1 against the stage.
//  4. With touch every control is at least 44 px wide and 44 px high, each tested by itself, and no
//     key hint is shown.
//  5. Every screen has exactly one solid button (a type sample has none). It is on the first screen
//     and above the notices.
//  6. The three names are there where the screen has them, in their order, and are the names of
//     the record that was asked for. A question names no muscle.
//  7. The pin that the screen must have is there: a card for one muscle, a ring in a question,
//     two cards in a comparison, none for a muscle that cannot be seen. Each card names the muscle
//     of its record, its dot stands on the measured place of that muscle, and its line joins the
//     two. Cards stay on the screen, hold their text, keep 12 px from the text column and the view
//     controls, and lie over no word, no control and no other card.
//  8. From 1024 px the AI notice, the report link and the model credit are whole on the first
//     screen, at the top of the page and after scrolling to its end, and nothing covers them.
//  9. The model stands by the framing rule of docs/DESIGN.md: size and place, measured. In a
//     comparison each limb is checked by itself: one scale, the frame of the asked muscle in both,
//     and the second muscle, its dot and its line clear of the view controls and their dark ground.
//     At 200% zoom the muscle itself is measured against the band, and counted on the screenshot.
// 10. "Cannot be seen from this side" agrees with the red pixels on the screenshot, for the body
//     and for the limb of a comparison, also while the model loads or has failed to load.
// 11. A name breaks only at a space or after a hyphen that it has: the drawn lines of the titles
//     and of the cards are read letter by letter, on every screen and, as a type sample, for every
//     name of the records in both languages at 1024 and 1440 px.
// 12. Feedback: a name that several muscles share shows the learner's words and no single muscle;
//     an answer from another region is shown by its name with a line that says so; an ID that the
//     records do not have becomes no other muscle; a reload shows the same.
// 13. A session: "End" counts a graded answer and goes on with the next question; after the last
//     question come the corrections, within 12 attempts a day, and "we will ask again" is said only
//     when it is true. The words are compared with the ones written here (WORDS).
// 14. A long pasted answer stays inside its column and stops after three lines.
// 15. With one region there is no region select, and every muscle named is of that region, but for
//     the learner's own answer, which is then labelled.
// 16. The keyboard walk in both languages: skip link, Enter for the solid button, search that
//     keeps the chosen muscle, a list of results that ends inside the window and keeps the active
//     row in sight, the kinds of feedback, the message about an empty answer in the page language.
// 17. Motion: the camera moves and can be turned back; with reduced motion nothing animates.
// The self-test first breaks things on purpose and fails if the checks do not see them: a card
// over the controls, one comparison card on the other, a narrow touch target, the notices pushed
// off the screen, and each of the solid button, the names, the pin, the ring of a question and the
// two comparison cards with their lines taken away or given the wrong name.
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { buildNames } from "./make-names.mjs";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("astro/package.json"))("sharp");

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "screenshots");
const RECORDS = new Map((await buildNames()).map((m) => [m.id, m]));
const pictureData = await readFile(join(here, "img/pictures.js"), "utf8");
const ASKED = "ta2-2464";
const MIXUP = "ta2-2469";
// The measured place and size of each muscle in each still (written by make-images.mjs).
const P = (() => {
  const page = {};
  new Function("window", pictureData)(page);
  return page.STAGE_PICTURES;
})();
const TOTAL = 18; // questions in the sample session
const FIXES = 3; // its misses
const CAP = 12; // correction attempts a day (docs/specs/11-review-schedule.md)
// The words that carry a promise or a decision, as docs/specs/4-interface.md has them. The page
// must say exactly these.
const WORDS = {
  ru: {
    need: "Напишите название или нажмите «Не помню».",
    several:
      "Так называется не одна мышца, а {n}. Какую из них вы имели в виду, мы не знаем, поэтому не показываем ни одну.",
    elsewhere: "Эта мышца из другой области.",
    progress: "Вопрос {n} из 18",
    progressFix: "Исправление ошибок: осталось {n}",
    againRight: "Вернётся через 3 дня.",
    againNearly: "Вернётся через 2 дня.",
    againWrong: "Спросим ещё раз в конце занятия.",
    againOnceMore: "Спросим ещё раз в конце исправлений.",
    againFixed: "Исправлено. Мышца вернётся не раньше завтра.",
    againLater:
      "На сегодня исправления закончились: их 12 в день. Мышца вернётся не раньше завтра.",
    over: "Без исправления остались мышцы: {n}. Они вернутся не раньше завтра.",
    answered: "Отвечено {n} из 18.",
    fully: "С этой стороны мышца не видна.",
    hardly: "С этой стороны мышца почти не видна.",
  },
  en: {
    need: "Write a name, or press “I don't remember”.",
    several:
      "{n} muscles have this name. We cannot tell which one you meant, so we show none of them.",
    elsewhere: "This muscle belongs to another region.",
    progress: "Question {n} of 18",
    progressFix: "Corrections: {n} left",
    againRight: "It comes back in 3 days.",
    againNearly: "It comes back in 2 days.",
    againWrong: "We will ask again at the end of the session.",
    againOnceMore: "We will ask once more at the end of the corrections.",
    againFixed: "Corrected. It comes back tomorrow at the earliest.",
    againLater:
      "Today's corrections are used up: there are 12 a day. It comes back tomorrow at the earliest.",
    over: "Muscles left without a correction: {n}. They come back tomorrow at the earliest.",
    answered: "{n} of 18 answered.",
    fully: "The muscle cannot be seen from this side.",
    hardly: "The muscle can hardly be seen from this side.",
  },
};
const words = (lang, key, n) => WORDS[lang][key].replace("{n}", String(n));
// what the one solid button of each screen says
const SOLID = {
  ru: {
    start: "Начать занятие",
    atlas: "Открыть атлас",
    test: "Проверить себя",
    nextMuscle: "Следующая мышца",
    answer: "Ответить",
    next: "Дальше",
    misses: "Посмотреть ошибки",
    goOn: "Продолжить занятие",
  },
  en: {
    start: "Start the session",
    atlas: "Open the atlas",
    test: "Test yourself",
    nextMuscle: "Next muscle",
    answer: "Answer",
    next: "Next",
    misses: "Look at the misses",
    goOn: "Go on with the session",
  },
};

// The prototype also opens from the disk. Here it is served from this computer only, so that the
// checks can read its files. The folder above is served, because the page takes its icon from ../logo.
const TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};
const server = createServer(async (req, res) => {
  const path =
    normalize(
      decodeURIComponent(new URL(req.url, "http://x").pathname),
    ).replace(/^[/\\]+/, "") || "index.html";
  try {
    if (path.startsWith("..")) throw new Error("outside");
    const body = await readFile(join(here, "..", path));
    res
      .writeHead(200, {
        "content-type": TYPES[extname(path)] ?? "application/octet-stream",
      })
      .end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const page0 = `http://127.0.0.1:${server.address().port}/stage/index.html`;
// "--walk" runs the self-test, the keyboard walk and the motion check, and takes no pictures
const walkOnly = process.argv[2] === "--walk";
const filter = walkOnly ? "" : (process.argv[2] ?? "");

const W100 = "W".repeat(100);
const RU100 = "Ж".repeat(100);
// The five screens.
const MOMENTS = {
  "1-arrive": "",
  "2-explore": "m=explore",
  "3-question": "m=question",
  "4-feedback": "m=feedback",
  "5-end": "m=end",
};
// Their states. The muscle of each state is named, so that the names can be checked.
const EXTRA = {
  "2-explore--view-back": "m=explore&view=back",
  "2-explore--view-left": "m=explore&view=left",
  "2-explore--view-right": "m=explore&view=right",
  "2-explore--brighter": "m=explore&bright=1",
  "2-explore--no-3d-shape": "m=explore&id=ta2-2475",
  "2-explore--no-picture-in-the-prototype": "m=explore&id=ta2-2469",
  "3-question--view-right": "m=question&view=right",
  // the model is not there yet, or has failed, and the muscle cannot be seen: both are said
  "3-question--view-right--loading": "m=question&view=right&state=loading",
  "3-question--view-back--error": "m=question&view=back&state=error",
  // after the last question the misses come again, within the attempts of the day
  "3-question--correction": "m=question&n=18&fix=3",
  "4-feedback--correct": "m=feedback&result=right",
  "4-feedback--nearly": "m=feedback&result=nearly",
  "4-feedback--unknown": "m=feedback&result=unknown",
  "4-feedback--skipped": "m=feedback&result=skip",
  "4-feedback--named-has-no-shape": "m=feedback&named=ta2-2475",
  // «Червеобразные мышцы» is the name of two muscles, of the hand and of the foot
  "4-feedback--name-of-several": "m=feedback&named=ta2-2532,ta2-2685",
  "4-feedback--id-not-in-the-records": "m=feedback&named=ta2-0000",
  "4-feedback--last-question-missed": "m=feedback&result=skip&n=18",
  "4-feedback--correction-missed":
    "m=feedback&result=unknown&said=xyz&n=18&fix=3&tries=1",
  "4-feedback--corrected": "m=feedback&result=right&n=18&fix=1&tries=2",
  "4-feedback--corrections-used-up":
    "m=feedback&result=skip&n=18&fix=2&tries=11",
  "4-feedback--long-answer-latin": `m=feedback&result=unknown&said=${W100}`,
  "4-feedback--long-answer-russian": `m=feedback&result=unknown&said=${encodeURIComponent(RU100)}`,
  "4-feedback--view-back": "m=feedback&view=back",
  "4-feedback--view-left": "m=feedback&view=left",
  "4-feedback--view-right": "m=feedback&view=right",
  "5-end--early": "m=end&end=early",
  "5-end--some-put-off": "m=end&over=2",
  // the longest names of the records, as a type sample that points at no muscle
  "sample--longest-russian": "m=explore&state=sample&id=ta2-2525",
  "sample--longest-latin-english": "m=explore&state=sample&id=ta2-2238",
  "sample--longest-word": "m=explore&state=sample&id=ta2-2156",
  // the longest part of a name that has no hyphen to break at
  "sample--longest-part": "m=explore&state=sample&id=ta2-2196",
  "state--loading": "state=loading",
  "state--error": "state=error",
  "state--nothing-due": "state=empty",
};
// States of the one region that the app has today. Its samples stay in that region.
const ARM_EXTRA = {
  "arm--2-explore--view-back": "scope=arm&m=explore&view=back",
  "arm--2-explore--view-right": "scope=arm&m=explore&view=right",
  "arm--2-explore--no-3d-shape": "scope=arm&m=explore&id=ta2-2520",
  "arm--4-feedback--view-back": "scope=arm&m=feedback&view=back",
  // the answer names a muscle of the thigh while the shoulder and arm are learned
  "arm--4-feedback--named-in-another-region":
    "scope=arm&m=feedback&named=ta2-2638",
  "arm--sample--longest-russian":
    "scope=arm&m=explore&state=sample&id=ta2-2525",
  "arm--sample--longest-latin-english":
    "scope=arm&m=explore&state=sample&id=ta2-2531",
  "arm--sample--longest-word": "scope=arm&m=explore&state=sample&id=ta2-2468",
};
const ARM = Object.fromEntries(
  Object.entries(MOMENTS).map(([k, q]) => [
    `arm--${k}`,
    ["scope=arm", q].filter(Boolean).join("&"),
  ]),
);
const SIZES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  wide: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
  // tablets held sideways: touch, no hover, no keys. The first is the smallest size supported.
  tablet: {
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  },
  "tablet-mid": {
    viewport: { width: 1180, height: 820 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  },
  "tablet-large": {
    viewport: { width: 1366, height: 1024 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  },
  // the same smallest size as a window with a mouse and keys
  small: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 },
  laptop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  // a 1366 x 768 laptop with the bars of its browser
  short: { viewport: { width: 1366, height: 650 }, deviceScaleFactor: 1 },
  // 1440 x 900 zoomed to 200%: the narrow layout, which is a fallback and not a phone design
  zoomed: { viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 },
};

// The pictures are kept as JPEG so that the repository stays light. The checks read the PNG.
const JPEG = { quality: 80, mozjpeg: true, chromaSubsampling: "4:4:4" };
// Every state is checked at every size. Kept are the pictures that the spec and a review need: the
// five screens in both languages at 1440 x 900 and at 1024 x 768 with touch, and their states.
const KEPT = [
  /^[1-5]-[a-z]+--(ru|en)--(desktop|tablet)\.jpg$/,
  /^5-end--early--(ru|en)--(desktop|tablet)\.jpg$/,
  /^4-feedback--(correct|nearly|unknown|skipped|named-has-no-shape)--ru--(desktop|tablet)\.jpg$/,
  /^4-feedback--(correct|nearly|unknown|skipped)--en--desktop\.jpg$/,
  /^4-feedback--view-(back|left|right)--ru--(desktop|tablet)\.jpg$/,
  /^4-feedback--long-answer-(latin|russian)--ru--tablet\.jpg$/,
  /^2-explore--view-back--(ru|en)--(desktop|tablet)\.jpg$/,
  /^2-explore--view-(left|right)--ru--desktop\.jpg$/,
  /^3-question--view-right--ru--(desktop|tablet)\.jpg$/,
  /^2-explore--(brighter|no-picture-in-the-prototype)--ru--desktop\.jpg$/,
  /^2-explore--no-3d-shape--(ru--(desktop|tablet)|en--desktop)\.jpg$/,
  /^sample--longest-russian--ru--(desktop|tablet)\.jpg$/,
  /^sample--longest-latin-english--en--(desktop|tablet)\.jpg$/,
  /^sample--longest-word--(ru--(desktop|tablet)|en--tablet)\.jpg$/,
  /^state--(loading|error|nothing-due)--ru--desktop\.jpg$/,
  /^state--error--ru--tablet\.jpg$/,
  /^arm--[1-5]-[a-z]+--ru--(desktop|tablet)\.jpg$/,
  /^arm--(1-arrive|2-explore)--en--tablet\.jpg$/,
  /^arm--2-explore--view-back--ru--tablet\.jpg$/,
  /^(2-explore|5-end)--ru--wide\.jpg$/,
  /^3-question--(view-right--loading|correction)--ru--(desktop|tablet)\.jpg$/,
  /^3-question--view-back--error--ru--desktop\.jpg$/,
  /^4-feedback--name-of-several--(ru--(desktop|tablet)|en--desktop)\.jpg$/,
  /^4-feedback--(last-question-missed|corrected)--ru--desktop\.jpg$/,
  /^4-feedback--corrections-used-up--(ru|en)--desktop\.jpg$/,
  /^5-end--some-put-off--ru--(desktop|tablet)\.jpg$/,
  /^arm--4-feedback--named-in-another-region--(ru--(desktop|tablet)|en--tablet)\.jpg$/,
  /^sample--longest-part--ru--tablet\.jpg$/,
];
const keep = (shot, file) => sharp(shot).jpeg(JPEG).toFile(file);

const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);
const lowest = { text: 99, where: "", line: 99 };
const shares = { muscle: [], rest: [], two: [], second: [], band: [] };
let pages = 0;

const lin = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const isRed = (r, g, b) => r > 120 && r > g * 1.7 && r > b * 1.7;

// How many red pixels the lit muscle has in each still, from the files themselves. A view is
// compared with the one that shows most.
async function redOf(file) {
  const { data } = await sharp(join(here, file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] > 127 && isRed(data[i], data[i + 1], data[i + 2])) n++;
  return n;
}
const VIEWS = ["front", "back", "left", "right"];
const RED = {};
for (const kind of ["body", "arm", "limb"]) {
  RED[kind] = {};
  for (const v of VIEWS)
    RED[kind][v] = await redOf(`img/${kind}-${v}-biceps.webp`);
  RED[kind].most = Math.max(...VIEWS.map((v) => RED[kind][v]));
}

/** The part of the stage that is free of text and controls (docs/DESIGN.md, "Framing"). */
function freeArea(width) {
  const pad = Math.min(112, Math.max(20, 0.053 * width));
  const padRight = Math.min(56, Math.max(20, 0.028 * width));
  const left = pad + Math.min(0.4 * width, 620);
  const right = Math.max(left + 240, width - padRight - 190 - 20);
  return { left, right };
}

/**
 * What a screen must show, from what was asked for alone: the address, the language, the records
 * and the measurements of the stills. Nothing here is read from the page.
 */
function expected(query, lang) {
  const q = new URLSearchParams(query);
  const pick = (key, values, otherwise) =>
    values.includes(q.get(key)) ? q.get(key) : otherwise;
  const count = (key, most, otherwise) => {
    const n = Number(q.get(key));
    return q.has(key) && Number.isInteger(n) && n >= 0 && n <= most
      ? n
      : otherwise;
  };
  const m = pick(
    "m",
    ["arrive", "explore", "question", "feedback", "end"],
    "arrive",
  );
  const scope = pick("scope", ["arm"], "body");
  const view = pick("view", VIEWS, "front");
  const state = pick("state", ["loading", "error", "empty", "sample"], "");
  const id = q.get("id") ?? ASKED;
  const session = m === "question" || m === "feedback";
  const feedback = m === "feedback";
  // the answer: the muscles it named. An ID that the records do not have names nothing.
  const ids = q.has("named")
    ? q.get("named").split(",").filter(Boolean)
    : [MIXUP];
  const known = ids.length > 0 && ids.every((x) => RECORDS.has(x));
  let result = pick(
    "result",
    ["right", "nearly", "other", "unknown", "skip"],
    "other",
  );
  if (result === "other" && !known) result = "unknown";
  const other = feedback && result === "other";
  const one = other && ids.length === 1 ? RECORDS.get(ids[0]) : null;
  const compare = one?.id === MIXUP;
  const sample = m === "explore" && state === "sample";
  const record =
    m === "explore" ? RECORDS.get(id) : session ? RECORDS.get(ASKED) : null;
  // the stage: only the asked muscle has stills
  const lit = session || (m === "explore" && !sample && id === ASKED);
  const cam = compare ? "two" : lit ? "muscle" : "rest";
  const shot = P[scope].views[view];
  const limbs = P.limbs[view];
  const hidden = cam === "muscle" ? shot.hidden : "";
  const pin =
    cam === "two"
      ? "two"
      : cam === "muscle"
        ? hidden === "fully"
          ? ""
          : m === "question"
            ? "ask"
            : "card"
        : scope === "arm" && m === "arrive" && !state
          ? "region"
          : "";
  const cards = [];
  if (pin === "card")
    cards.push({
      role: "explore",
      record: RECORDS.get(ASKED),
      at: shot.pin,
      cam: "a",
      hidden: "",
    });
  if (pin === "two")
    cards.push(
      {
        role: "right",
        record: RECORDS.get(ASKED),
        at: limbs.right.pin,
        cam: "a",
        hidden: limbs.right.hidden,
      },
      {
        role: "yours",
        record: RECORDS.get(MIXUP),
        at: limbs.named.pin,
        cam: "b",
        hidden: limbs.named.hidden,
      },
    );
  if (pin === "region") cards.push({ role: "region" });
  if (sample)
    for (let i = 0; i < 3; i++) cards.push({ role: "sample", record });
  // the session: corrections after the last question, and what is promised about a miss
  const fix = session ? count("fix", FIXES, 0) : 0;
  const tries = count("tries", CAP, 0);
  const good = result === "right" || result === "nearly";
  // a missed correction goes to the back of the misses that wait; a miss of the session waits
  // behind the other misses of the sample
  const room = tries + (fix || FIXES - 1) < CAP;
  const again = !feedback
    ? ""
    : good
      ? fix
        ? "againFixed"
        : result === "right"
          ? "againRight"
          : "againNearly"
      : !room
        ? "againLater"
        : fix
          ? "againOnceMore"
          : "againWrong";
  const early = m === "end" && q.get("end") === "early";
  return {
    m,
    lang,
    scope,
    view,
    state,
    result,
    record,
    // exactly one solid button on a screen; a type sample is no screen of the app
    solid: sample ? 0 : 1,
    solidName: sample
      ? ""
      : SOLID[lang][
          m === "arrive"
            ? state === "empty"
              ? "atlas"
              : "start"
            : m === "explore"
              ? id === ASKED
                ? "test"
                : "nextMuscle"
              : m === "question"
                ? "answer"
                : feedback
                  ? "next"
                  : early
                    ? "goOn"
                    : "misses"
        ],
    // the three names: on the page of a muscle and in feedback
    names: m === "explore" || feedback ? record : null,
    cam,
    hidden,
    pin,
    cards,
    ask: pin === "ask" ? { at: shot.pin } : null,
    limbs,
    // a note on the stage: the model loads or has failed, or the prototype has no still
    note:
      state === "loading" ||
      state === "error" ||
      (m === "explore" && !sample && id !== ASKED && record.shape !== false),
    named: !other
      ? null
      : one
        ? {
            record: one,
            elsewhere: scope === "arm" && one.region !== "upper-limb",
          }
        : { several: ids.length },
    compare,
    echo:
      feedback && (["nearly", "unknown"].includes(result) || (other && !one)),
    again: again ? words(lang, again) : "",
    progress: !session
      ? ""
      : fix
        ? words(lang, "progressFix", fix)
        : words(lang, "progress", count("n", TOTAL, 7) || 7),
    over:
      m === "end" && !early && count("over", FIXES, 0)
        ? words(lang, "over", count("over", FIXES, 0))
        : "",
    answered: early
      ? words(lang, "answered", count("answered", TOTAL - 1, 6))
      : "",
  };
}

// What the page reports about itself, measured in the page.
function measure() {
  const vw = innerWidth;
  const vh = innerHeight;
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      w: r.width,
      h: r.height,
    };
  };
  // Seen: it has a size of its own, nothing above it is switched off or transparent, and no
  // clipping parent cuts it away. A parent of zero size that does not clip hides nothing: the
  // pins are positioned by such parents.
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    if (getComputedStyle(el).visibility !== "visible") return false;
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || Number(s.opacity) <= 0.05) return false;
      if (e !== el && s.overflow !== "visible") {
        const p = e.getBoundingClientRect();
        if (
          r.right <= p.left ||
          r.left >= p.right ||
          r.bottom <= p.top ||
          r.top >= p.bottom
        )
          return false;
      }
    }
    return true;
  };
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (
      !n.textContent.trim() ||
      el.closest(".sr, .skip, option, script") ||
      !visible(el)
    )
      continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 1) continue;
    const s = getComputedStyle(el);
    const colour = s.color.match(/[\d.]+/g).map(Number);
    texts.push({
      text: n.textContent.trim().slice(0, 40),
      size: Number.parseFloat(s.fontSize),
      colour,
      key: el.tagName === "KBD",
      onStage: !!el.closest(".stage"),
      top: r.top,
      bottom: r.bottom,
      x: r.left + scrollX,
      y: r.top + scrollY,
      w: r.width,
      h: r.height,
      left: r.left,
      right: r.right,
    });
  }
  const controls = [...document.querySelectorAll("a, button, input, select")]
    .filter((el) => !el.closest(".sr, .skip") || el.matches("input.sr"))
    .map((el) => ({ el, target: el.closest("label") ?? el }))
    // a radio button is pressed through its label
    .filter(({ target }) => visible(target))
    .map(({ el, target }) => ({
      name: (
        target.innerText ||
        el.getAttribute("aria-label") ||
        el.id ||
        el.tagName
      )
        .trim()
        .slice(0, 30),
      onStage: !!el.closest(".stage"),
      ...box(target),
    }));
  // the text of a card or a note stays inside its box (a ground drawn around it does not count)
  const textInside = (el, r) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].every(
      (k) =>
        k.width === 0 ||
        (k.left >= r.left - 1 &&
          k.right <= r.right + 1 &&
          k.top >= r.top - 1 &&
          k.bottom <= r.bottom + 1),
    );
  };
  // the name cards, the ring of a question and a note on the stage
  const cards = [
    ...document.querySelectorAll(".pin-label, .pin-q, .stage-note"),
  ]
    .filter(visible)
    .map((el) => {
      const r = el.getBoundingClientRect();
      const inside = [...el.querySelectorAll("*")]
        .filter(visible)
        .every((c) => {
          const k = c.getBoundingClientRect();
          return (
            k.left >= r.left - 1 &&
            k.right <= r.right + 1 &&
            k.top >= r.top - 1 &&
            k.bottom <= r.bottom + 1
          );
        });
      return {
        kind: el.matches(".stage-note")
          ? "note"
          : el.matches(".pin-q")
            ? "ask"
            : "card",
        cap: el.matches(".pin-cap"),
        // which pin it belongs to
        role: el.closest(".type-sample")
          ? "sample"
          : el.closest(".pin-right")
            ? "right"
            : el.closest(".pin-yours")
              ? "yours"
              : el.closest(".pin-region")
                ? "region"
                : el.closest("#pin-explore")
                  ? "explore"
                  : "",
        text: el.innerText.trim().replace(/\s+/g, " ").slice(0, 60),
        holds: inside && textInside(el, r),
        words: [...el.querySelectorAll("b, .latin")].map((x) => x.textContent),
        ...box(el),
      };
    });
  // each pin: where its dot stands and where its line runs, if they are seen
  const pinOf = (selector, dotSelector) => {
    const el = document.querySelector(selector);
    const dot = el.querySelector(dotSelector);
    const line = el.querySelector(".pin-line");
    const r = dot.getBoundingClientRect();
    return {
      dot: visible(dot)
        ? { x: r.left + r.width / 2, y: r.top + r.height / 2, ...box(dot) }
        : null,
      line: visible(line) ? box(line) : null,
    };
  };
  const shown = (selector) => {
    const el = document.querySelector(selector);
    return el && visible(el) ? el.textContent.trim().replace(/\s+/g, " ") : "";
  };
  // Where the drawn lines of a name end. A line may end at a space or after a hyphen; anything
  // else is a word that was broken. Returned are the broken places.
  const brokenWords = (el) => {
    const bad = [];
    const range = document.createRange();
    let last = null;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.textContent;
      for (let i = 0; i < text.length; i++) {
        if (/[ \n\t]/.test(text[i])) {
          if (last) last.space = true;
          continue;
        }
        range.setStart(n, i);
        range.setEnd(n, i + 1);
        const r = range.getClientRects()[0];
        if (!r || r.width === 0) continue;
        if (
          last &&
          r.top > last.top + r.height / 2 &&
          !last.space &&
          last.char !== "-"
        )
          bad.push(`${last.char}|${text[i]}`);
        last = { top: r.top, char: text[i], space: false };
      }
    }
    return bad;
  };
  const viewsEl = document.querySelector("#views");
  const ground = getComputedStyle(viewsEl, "::before");
  const viewsBox = viewsEl.getBoundingClientRect();
  const q = document.querySelector("#q");
  const qs = getComputedStyle(q);
  const pen = document.createElement("canvas").getContext("2d");
  pen.font = `${qs.fontWeight} ${qs.fontSize} ${qs.fontFamily}`;
  const data = { ...document.documentElement.dataset };
  const solid = [...document.querySelectorAll(".panel .btn-solid")].filter(
    visible,
  );
  const panel = document.querySelector(
    `[data-panel="${data.m === "arrive" && data.state === "empty" ? "empty" : data.m}"]`,
  );
  const shownPanel = [...document.querySelectorAll(".panel")].find(visible);
  const namesBlock = shownPanel?.querySelector(".names");
  const names = namesBlock && visible(namesBlock) ? namesBlock : null;
  const said = document.querySelector("#verdict-said");
  const answer = document.querySelector("#answer");
  const scale = (sel) => {
    const img = document.querySelector(sel);
    return img.naturalWidth
      ? img.getBoundingClientRect().width / img.naturalWidth
      : 0;
  };
  return {
    vw,
    vh,
    scrollW: document.documentElement.scrollWidth,
    scrollH: document.documentElement.scrollHeight,
    data,
    texts,
    controls,
    cards,
    pins: {
      explore: pinOf("#pin-explore", ".pin-dot"),
      ask: pinOf(".pin-question", ".pin-dot"),
      right: pinOf(".pin-right", ".pin-dot"),
      yours: pinOf(".pin-yours", ".pin-ring"),
    },
    // the dark ground under the view controls: this box
    ground: {
      left: viewsBox.left + Number.parseFloat(ground.left),
      top: viewsBox.top + Number.parseFloat(ground.top),
      right: viewsBox.right - Number.parseFloat(ground.right),
      bottom: viewsBox.bottom - Number.parseFloat(ground.bottom),
    },
    stage: box(document.querySelector(".stage")),
    breaks: [...document.querySelectorAll("[data-name], .missed-list a")]
      .filter(visible)
      .flatMap((el) =>
        brokenWords(el).map((at) => ({
          text: el.textContent.trim().slice(0, 40),
          at,
        })),
      ),
    again: shown("#again"),
    need: shown("#answer-need"),
    more: shown("#verdict-more"),
    mixNote: shown("#mix-note"),
    over: shown("#end-over"),
    endStrong: shown("#end-strong"),
    progress:
      [...document.querySelectorAll("[data-progress-text]")]
        .filter(visible)
        .map((el) => el.textContent.trim())[0] ?? "",
    viewsNoteSeen: shown("#views-note"),
    placeholder: {
      text: q.placeholder,
      need: pen.measureText(q.placeholder).width,
      room: q.clientWidth,
    },
    views: box(document.querySelector("#views")),
    viewsNote: document.querySelector("#views-note").textContent,
    column: box(document.querySelector(".column")),
    foot: [...document.querySelectorAll(".foot span, .foot a")].map((el) => {
      const r = el.getBoundingClientRect();
      // a link that wraps is tested in the middle of its first line, which its box may not hold
      const line = el.getClientRects()[0] ?? r;
      const top = document.elementFromPoint(
        (line.left + line.right) / 2,
        (line.top + line.bottom) / 2,
      );
      return {
        text: el.textContent.trim().slice(0, 30),
        onTop: !!top && (el === top || el.contains(top)),
        ...box(el),
      };
    }),
    footTop: document.querySelector(".foot").getBoundingClientRect().top,
    // a button's words stand in its first span; its key hint is not a part of them
    solid: solid.map((b) => ({
      name: (b.querySelector("span")?.textContent ?? b.innerText).trim(),
      ...box(b),
    })),
    regionSelect: visible(document.querySelector("#region-box")),
    names: names
      ? {
          page: names.querySelector("h1").textContent,
          latin: names.querySelector(".name-latin [lang='la']")?.textContent,
          also: visible(names.querySelector(".name-also") ?? names)
            ? (names.querySelector("#also")?.textContent ?? "")
            : "",
          other: names.querySelector(".name-other [lang]")?.textContent,
          otherLang: names.querySelector(".name-other [lang]")?.lang,
          tops: [".display", ".name-latin", ".name-other"].map(
            (s) => names.querySelector(s).getBoundingClientRect().top,
          ),
          split:
            names.querySelector("h1").scrollWidth >
            names.querySelector("h1").clientWidth + 1,
        }
      : null,
    named: visible(document.querySelector(".facts-mix"))
      ? [".mix-name", ".facts-mix .latin", ".mix-other"].map((s) => {
          const el = document.querySelector(s);
          return { text: el.textContent, top: el.getBoundingClientRect().top };
        })
      : null,
    tell: visible(document.querySelector(".facts-mix .tell")),
    said: visible(said)
      ? {
          ...box(said),
          lines: Math.round(
            said.getBoundingClientRect().height /
              Number.parseFloat(getComputedStyle(said).lineHeight),
          ),
        }
      : null,
    answer: visible(answer) ? box(answer) : null,
    panelShown: !!panel && visible(panel),
    unseenCards: ["right", "named"].map((side) => {
      const el = document.querySelector(`#unseen-${side}`);
      return visible(el) ? el.textContent : "";
    }),
    shownNames: [...document.querySelectorAll("[data-name$='.page']")]
      .filter(visible)
      .map((el) => el.textContent),
    // the camera frames as drawn
    frame: {
      a: box(document.querySelector(".cam-a")),
      b: box(document.querySelector(".cam-b")),
      litScale: scale(".pic-lit"),
      limbScale: scale(".pic-limb"),
    },
    scrollY,
  };
}

const hits = (c, o) =>
  c.left < o.right - 1 &&
  c.right > o.left + 1 &&
  c.top < o.bottom - 1 &&
  c.bottom > o.top + 1;

const shortLatin = (latin) =>
  latin.replace(/^Musculus /, "m. ").replace(/^Musculi /, "mm. ");
const ROLE = {
  explore: "the name card",
  right: "the card of the right answer",
  yours: "the card of the learner's answer",
  region: "the card of the region",
  sample: "a sample card",
};

/**
 * Everything that can be judged from the measurements. `want` is what the screen must show
 * (expected()). Returns the problems found.
 */
function judge(m, { touch, moment, main, want }) {
  const found = [];
  // the pages that the self-test breaks on purpose are left out of the shares that are printed
  const tally = (list, share) => {
    if (moment !== "self-test") list.push(share);
  };
  const say = (what) => found.push(what);
  const wide = m.vw >= 960;
  const { lang } = want;
  const otherLang = lang === "ru" ? "en" : "ru";
  if (!m.panelShown) say(`the screen "${m.data.m}" is not shown`);
  if (m.data.m !== want.m)
    say(`the screen is "${m.data.m}", and "${want.m}" was asked for`);
  if (m.scrollW > m.vw + 1) say(`scrolls sideways (${m.scrollW} > ${m.vw})`);
  // From 900 px of height the five screens fit the window. In a lower window the page of a muscle,
  // the feedback and the end of a session may be longer: then the page scrolls under the notices,
  // and the solid button must still be on the first screen (checked below).
  const mayScroll = m.vh < 900 && !/(arrive|question)$/.test(moment);
  if (main && m.vw >= 960 && !mayScroll && m.scrollH > m.vh + 1)
    say(`the screen is ${m.scrollH}px high and the window ${m.vh}`);

  for (const t of m.texts) {
    if (t.size < 14) say(`text under 14px: "${t.text}" ${t.size}px`);
    if (t.left < -1 || t.right > m.vw + 1)
      say(`text leaves the screen: "${t.text}"`);
    if (touch && t.key) say(`a key hint is shown with touch: "${t.text}"`);
  }
  for (const c of m.controls) {
    if (c.left < -1 || c.right > m.vw + 1)
      say(`control leaves the screen: "${c.name}"`);
    // each direction by itself: a target 26 px wide and 44 px high is too small
    if (touch && c.w < 43.5)
      say(`control narrower than 44px: "${c.name}" ${Math.round(c.w)}px`);
    if (touch && c.h < 43.5)
      say(`control lower than 44px: "${c.name}" ${Math.round(c.h)}px`);
  }
  if (m.placeholder.need > m.placeholder.room)
    say(
      `the placeholder "${m.placeholder.text}" needs ${Math.round(m.placeholder.need)}px and has ${Math.round(m.placeholder.room)}`,
    );
  if (m.solid.length !== want.solid)
    say(
      `${m.solid.length} solid buttons on the screen, and it must have ${want.solid}`,
    );
  if (want.solid && m.solid[0] && m.solid[0].name !== want.solidName)
    say(
      `the solid button reads "${m.solid[0].name}", and on this screen it is "${want.solidName}"`,
    );
  for (const b of m.breaks)
    say(`the name "${b.text}" is broken inside a word, at "${b.at}"`);

  // The pin: what the screen must have, by the request. Under 960 px the card of the region and
  // the type sample are not shown.
  if (m.data.cam !== want.cam)
    say(`the camera is "${m.data.cam}", and this screen has "${want.cam}"`);
  const cards = m.cards.filter((c) => c.kind === "card");
  const wanted = want.cards.filter(
    (c) => wide || (c.role !== "region" && c.role !== "sample"),
  );
  const list = (all) =>
    all
      .map((c) => c.role)
      .sort()
      .join(", ") || "none";
  if (list(cards) !== list(wanted))
    say(
      `name cards seen: ${list(cards)}; this screen must show: ${list(wanted)}`,
    );
  const asks = m.cards.filter((c) => c.kind === "ask");
  if (asks.length !== (want.ask ? 1 : 0))
    say(
      `the ring of a question is seen ${asks.length} times, and must be ${want.ask ? "once" : "absent"}`,
    );
  const frames = { a: m.frame.a, b: m.frame.b };
  /** The dot of a pin stands on the measured place of its muscle, and its line joins dot and card. */
  const joined = (what, pin, card, at, cam, minimum) => {
    if (!pin.dot || !pin.line) return say(`${what} has no dot or no line`);
    const f = frames[cam];
    if (wide) {
      const x = f.left + at[0] * f.w;
      const y = f.top + at[1] * f.h;
      if (Math.hypot(pin.dot.x - x, pin.dot.y - y) > 2)
        say(
          `the dot of ${what} is at ${Math.round(pin.dot.x)}, ${Math.round(pin.dot.y)}, and its muscle at ${Math.round(x)}, ${Math.round(y)}`,
        );
    }
    const l = pin.line;
    const touches = (o, by) =>
      l.left <= o.right + by &&
      l.right >= o.left - by &&
      l.top <= o.bottom + by &&
      l.bottom >= o.top - by;
    if (!touches(card, 2) || !touches(pin.dot, 2))
      say(`${what} has left its line`);
    if (wide && minimum && Math.max(l.w, l.h) < minimum - 0.5)
      say(
        `the line of ${what} is ${Math.round(Math.max(l.w, l.h))}px long, under ${minimum}`,
      );
  };
  for (const w of wanted) {
    const what = ROLE[w.role];
    const drawn = cards.filter((c) => c.role === w.role);
    if (!drawn.length) continue;
    if (w.record)
      for (const c of drawn) {
        const names = [w.record[lang], shortLatin(w.record.la)];
        const got = [c.words[0], (c.words[1] ?? "").replace(/\u00a0/g, " ")];
        if (got[0] !== names[0] || got[1] !== names[1])
          say(
            `${what} says "${got.join(" / ")}", and its record "${names.join(" / ")}"`,
          );
      }
    if (!w.at) continue;
    const pin = m.pins[w.role];
    if (w.hidden === "fully") {
      // the card says in words that its muscle cannot be seen, and points at nothing
      if (pin.dot || pin.line)
        say(`${what} points at a muscle that cannot be seen`);
    } else
      joined(what, pin, drawn[0], w.at, w.cam, w.role === "explore" ? 40 : 0);
  }
  if (want.ask && asks[0])
    joined(
      "the ring of the question",
      m.pins.ask,
      asks[0],
      want.ask.at,
      "a",
      40,
    );

  if (wide) {
    // a card may lie over the body, but never over words, controls or another card, and it
    // keeps 12 px from the text column and the view controls
    const near = (c, o, by) =>
      c.left < o.right + by &&
      c.right > o.left - by &&
      c.top < o.bottom + by &&
      c.bottom > o.top - by;
    for (const c of m.cards) {
      const what = c.kind === "note" ? "a note on the stage" : "a name card";
      if (c.left < 0 || c.right > m.vw || c.top < 0 || c.bottom > m.vh)
        say(`${what} leaves the screen ("${c.text}")`);
      if (!c.holds) say(`${what} does not hold its text ("${c.text}")`);
      for (const t of m.texts)
        if (!t.onStage && hits(c, t)) say(`${what} lies over "${t.text}"`);
      for (const o of m.controls)
        if (!o.onStage && hits(c, o))
          say(`${what} lies over the control "${o.name}"`);
      // the text of a card is at most 15rem wide (13rem in a comparison under 1280 px), and the
      // padding and the edge add 30 px
      const widest = c.cap && m.vw < 1280 ? 238 : 270;
      if (c.kind === "card" && c.w > widest + 0.5)
        say(
          `${what} is ${Math.round(c.w)}px wide, over ${widest} ("${c.text}")`,
        );
      if (c.kind === "card" && c.role !== "sample") {
        if (near(c, m.views, 11.5))
          say(`${what} is closer than 12px to the view controls ("${c.text}")`);
        if (c.left < m.column.right + 11.5)
          say(`${what} is closer than 12px to the text column ("${c.text}")`);
        if (c.right > m.vw - 11.5)
          say(`${what} is closer than 12px to the window edge ("${c.text}")`);
      }
    }
    for (let i = 0; i < m.cards.length; i++)
      for (let j = i + 1; j < m.cards.length; j++)
        if (hits(m.cards[i], m.cards[j]))
          say(
            `two cards lie over each other ("${m.cards[i].text}", "${m.cards[j].text}")`,
          );
    if (want.note !== m.cards.some((c) => c.kind === "note"))
      say(
        `the note on the stage is ${want.note ? "missing" : "shown without a reason"}`,
      );
    for (const b of m.solid) {
      if (b.bottom > m.vh)
        say(
          `the solid button ends at ${Math.round(b.bottom)}, below the first screen`,
        );
      if (b.bottom > m.footTop + 1)
        say("the solid button lies under the notices");
    }
    // the three notices: whole, on the first screen, with nothing over them
    if (m.foot.length !== 3) say(`${m.foot.length} notices instead of 3`);
    for (const f of m.foot) {
      if (f.top < 0 || f.bottom > m.vh || f.left < 0 || f.right > m.vw)
        say(`the notice "${f.text}" is not whole on the first screen`);
      else if (!f.onTop) say(`the notice "${f.text}" is covered`);
    }
  }

  // the three names, in their order, as the record gives them
  if (!want.names) {
    if (m.names) say("three names are shown on a screen that has none");
    // in a question nothing names a muscle: the answer is not given away
    if (want.m === "question" && m.shownNames.length)
      say(`a question shows the name "${m.shownNames[0]}"`);
  } else if (!m.names) say("the three names are missing");
  else {
    const record = want.names;
    if (m.names.page !== record[lang])
      say(`the title is "${m.names.page}", the record says "${record[lang]}"`);
    if (m.names.latin !== record.la)
      say(
        `the Latin name is "${m.names.latin}", the record says "${record.la}"`,
      );
    if (m.names.other !== record[otherLang] || m.names.otherLang !== otherLang)
      say(
        `the other name is "${m.names.other}" (${m.names.otherLang}), the record says "${record[otherLang]}"`,
      );
    if (m.names.also !== (record.also ?? []).join("; "))
      say(`the older Latin form is "${m.names.also}"`);
    if (
      !(m.names.tops[0] < m.names.tops[1] && m.names.tops[1] < m.names.tops[2])
    )
      say("the three names are not in their order");
    if (m.names.split)
      say(`the title "${m.names.page}" is wider than its column`);
  }

  if (want.m === "feedback") {
    if (m.data.result !== want.result)
      say(
        `the result is "${m.data.result}", and "${want.result}" follows from the answer`,
      );
    const one = want.named?.record;
    if (!!m.named !== !!one)
      say(
        `"You named" is ${m.named ? "shown" : "missing"} for an answer that names ${one ? "one muscle" : "no single muscle"}`,
      );
    if (m.named && one) {
      const names = [one[lang], one.la, one[otherLang]];
      m.named.forEach((n, i) => {
        if (n.text !== names[i])
          say(
            `the named muscle is shown as "${n.text}", the record says "${names[i]}"`,
          );
      });
      // an answer from another region is kept, and labelled
      if ((m.mixNote === words(lang, "elsewhere")) !== want.named.elsewhere)
        say(
          `"another region" is ${want.named.elsewhere ? "not said" : "said"} for "${one[lang]}"`,
        );
    }
    // a name that several muscles share: the learner's words, and no single muscle
    const several = want.named?.several;
    if (several && m.more !== words(lang, "several", several))
      say(`a name of ${several} muscles is answered with "${m.more}"`);
    if (!several && m.more === words(lang, "several", 2))
      say("the screen says that several muscles share the name");
    // two muscles are compared only when the named one is known and has a picture
    if ((m.data.compare === "1") !== want.compare)
      say(`the comparison is ${m.data.compare ? "shown" : "missing"}`);
    if (m.tell !== want.compare)
      say('"How to tell them apart" does not follow the comparison');
    if (!!m.said !== want.echo)
      say(
        `the learner's answer is ${m.said ? "shown" : "missing"} for "${want.result}"`,
      );
    if (m.said) {
      if (m.said.left < m.column.left - 1 || m.said.right > m.column.right + 1)
        say("the learner's answer leaves its column");
      if (m.said.lines > 3)
        say(`the learner's answer takes ${m.said.lines} lines`);
    }
    // when the muscle returns: the promise that is true for this answer
    if (m.again !== want.again)
      say(`the last line is "${m.again}", and it must be "${want.again}"`);
  }
  if (want.progress && m.progress !== want.progress)
    say(
      `the place in the session reads "${m.progress}", not "${want.progress}"`,
    );
  if (want.m === "end") {
    if (m.over !== want.over)
      say(`misses without a correction: "${m.over}", not "${want.over}"`);
    if (want.answered && m.endStrong !== want.answered)
      say(
        `the count of answers reads "${m.endStrong}", not "${want.answered}"`,
      );
  }

  // words about what cannot be seen: said whatever else the stage has to say
  if (want.cam === "muscle") {
    const how = want.hidden;
    if ((m.data.unseen ?? "") !== how)
      say("the page does not know that the muscle is hidden");
    const line = how ? words(lang, how) : "";
    if (m.viewsNote !== line || (wide && m.viewsNoteSeen !== line))
      say(
        `beside the view controls stands "${wide ? m.viewsNoteSeen : m.viewsNote}", and the muscle is ${how ? `${how} hidden` : "visible"}`,
      );
  } else if (m.viewsNote)
    say("the note beside the view controls is said without a muscle");
  if (want.cam === "two")
    [want.limbs.right.hidden, want.limbs.named.hidden].forEach((how, i) => {
      if (!!m.unseenCards[i] !== !!how)
        say(
          `the card of limb ${i + 1} ${m.unseenCards[i] ? "says" : "does not say"} that its muscle is hidden (${how || "visible"})`,
        );
    });

  // one region: no region select, and no muscle of another region, but for the learner's own
  // answer, which is labelled
  if (want.scope === "arm") {
    if (m.regionSelect)
      say("the region select is shown although one region is ready");
    const answer = want.named?.elsewhere ? want.named.record : null;
    for (const name of m.shownNames)
      if (
        name !== answer?.[lang] &&
        ![...RECORDS.values()].some(
          (r) => r.region === "upper-limb" && (r.ru === name || r.en === name),
        )
      )
        say(`"${name}" is not a muscle of the shoulder and arm`);
  } else if (wide && !m.regionSelect) say("the region select is missing");

  // the framing rule
  const shot = P[want.scope].views[want.view];
  const sizes = Object.values(P[want.scope].views).map((x) => x.size);
  const limbSizes = Object.values(P.limbs).map((x) => x.right.size);
  const a = m.frame.a;
  const b = m.frame.b;
  const near = (got, rule, by, what) => {
    if (Math.abs(got - rule) > by)
      say(
        `${what}: ${Math.round(got * 100) / 100}, and the rule gives ${Math.round(rule * 100) / 100}`,
      );
  };
  /** The box of a muscle on the screen, from its measured middle and size in a camera frame. */
  const drawn = (f, mid, size) => ({
    left: f.left + (mid[0] - size[0] / 2) * f.w,
    right: f.left + (mid[0] + size[0] / 2) * f.w,
    top: f.top + (mid[1] - size[1] / 2) * f.h,
    bottom: f.top + (mid[1] + size[1] / 2) * f.h,
  });
  const longest = (all, f) =>
    Math.max(...all.map((s) => Math.max(s[0] * f.w, s[1] * f.h)));
  if (wide && want.state !== "sample") {
    const { left, right } = freeArea(m.vw);
    const free = right - left;
    const cx = (left + right) / 2;
    const cy = 39 + m.vh / 2;
    if (want.cam === "rest") {
      const [l, t, w, h] = shot.extent;
      const longer = Math.max(w * a.w, h * a.h);
      const capped = Math.abs(w * a.w - 0.85 * free) <= 2;
      if (!capped)
        near(
          longer / m.vh,
          0.82,
          0.01,
          "at rest the model's share of the stage height",
        );
      else if (longer / m.vh > 0.83) say("at rest the model is too large");
      near(
        a.left + (l + w / 2) * a.w,
        cx,
        2,
        "at rest the model's middle, across",
      );
      near(
        a.top + (t + h / 2) * a.h,
        cy,
        2,
        "at rest the model's middle, down",
      );
      if (a.left + l * a.w < left - 1 || a.left + (l + w) * a.w > right + 1)
        say("at rest the model leaves the free area");
      if (moment.endsWith("1-arrive")) tally(shares.rest, longer / m.vh);
    }
    if (want.cam === "muscle") {
      const longer = longest(sizes, a);
      const wider = Math.max(...sizes.map((s) => s[0] * a.w));
      const capped = Math.abs(wider - 0.5 * free) <= 2;
      if (!capped)
        near(
          longer / m.vh,
          0.44,
          0.01,
          "the chosen muscle's share of the stage height",
        );
      else if (longer / m.vh > 0.45) say("the chosen muscle is too large");
      near(
        a.left + shot.mid[0] * a.w,
        cx,
        2,
        "the chosen muscle's middle, across",
      );
      near(
        a.top + shot.mid[1] * a.h,
        cy,
        2,
        "the chosen muscle's middle, down",
      );
      tally(shares.muscle, longer / m.vh);
    }
    if (want.cam === "two") {
      // One scale and one framing for both limbs, set by the asked muscle. Which size: under
      // 1280 px wide 20%; else, in a window taller than 3:2, 22%; else 27%.
      const share = m.vw < 1280 ? 0.2 : m.vw / m.vh < 1.5 ? 0.22 : 0.27;
      const asked = want.limbs.right;
      const second = want.limbs.named;
      // the first limb, by itself: the asked muscle's size and place
      const longer = longest(limbSizes, a);
      near(
        longer / m.vh,
        share,
        0.01,
        "the asked muscle's share of the stage height in a comparison",
      );
      near(
        a.left + asked.mid[0] * a.w,
        left + free * 0.37,
        2,
        "the asked muscle's place in the first limb, across",
      );
      near(
        a.top + asked.mid[1] * a.h,
        cy,
        2,
        "the asked muscle's place in the first limb, down",
      );
      // the second limb, by itself: the same scale, and the same point of the limb at 85%
      near(b.w, a.w, 1, "the width of the second limb's frame");
      near(b.h, a.h, 1, "the height of the second limb's frame");
      near(
        b.left + asked.mid[0] * b.w,
        left + free * 0.85,
        2,
        "the place of the second limb, across",
      );
      near(
        b.top + asked.mid[1] * b.h,
        cy,
        2,
        "the place of the second limb, down",
      );
      // the second muscle is as large as it is beside the asked one, and stands where it lies:
      // it, its dot and its line stay clear of the view controls and of the dark under them
      const muscle = drawn(b, second.mid, second.size);
      const pin = m.pins.yours;
      const parts = [
        ["the second muscle", muscle],
        ["its dot", pin.dot],
        ["its line", pin.line],
      ];
      for (const [what, r] of parts) {
        if (!r) continue;
        if (r.right > m.views.left - 12 && r.bottom > m.views.top - 12)
          say(
            `in a comparison ${what} is closer than 12px to the view controls`,
          );
        if (hits(r, m.ground))
          say(
            `in a comparison ${what} lies in the dark under the view controls`,
          );
        if (r.left < left - 1)
          say(`in a comparison ${what} leaves the free area`);
      }
      if (muscle.top < 78 || muscle.bottom > m.vh)
        say("in a comparison the second muscle leaves the stage");
      tally(shares.two, longer / m.vh);
      tally(
        shares.second,
        Math.max(second.size[0] * b.w, second.size[1] * b.h) / m.vh,
      );
    }
  }
  // Under 960 px (a desktop zoomed to 200%) the stage is a band above the text. The muscle
  // itself is measured against the band, not the transparent frame around it.
  if (!wide) {
    const band = m.stage;
    const whole = (what, r) => {
      if (
        r.top < Math.max(band.top, 0) - 1 ||
        r.bottom > Math.min(band.bottom, m.vh) + 1 ||
        r.left < -1 ||
        r.right > m.vw + 1
      )
        say(`at 200% ${what} is not whole in the band on the first screen`);
    };
    if (want.cam === "muscle") {
      near(
        longest(sizes, a) / band.h,
        0.5,
        0.01,
        "at 200% the chosen muscle's share of the band",
      );
      whole("the chosen muscle", drawn(a, shot.mid, shot.size));
      tally(shares.band, longest(sizes, a) / band.h);
    }
    if (want.cam === "two") {
      near(
        longest(limbSizes, a) / band.h,
        0.27,
        0.01,
        "at 200% the asked muscle's share of the band in a comparison",
      );
      near(b.h, a.h, 1, "at 200% the height of the second limb's frame");
      whole(
        "the asked muscle",
        drawn(a, want.limbs.right.mid, want.limbs.right.size),
      );
      whole(
        "the second muscle",
        drawn(b, want.limbs.named.mid, want.limbs.named.size),
      );
    }
    if (want.cam === "rest") {
      // the region, or the body: its outline is 90% of the band, and whole in it
      const [l, t, w, h] = shot.region ?? shot.extent;
      near(
        (h * a.h) / band.h,
        0.9,
        0.02,
        "at 200% the share of the band that the model at rest has",
      );
      whole("the model at rest", drawn(a, [l + w / 2, t + h / 2], [w, h]));
    }
  }
  return found;
}

/** Waits until the picture stands still: the camera frame is the same for six frames in a row. */
function settled(page) {
  return page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    const where = () => {
      const r = document.querySelector(".cam-a").getBoundingClientRect();
      return [r.left, r.top, r.width, r.height].map(Math.round).join();
    };
    let last = "";
    for (let same = 0, n = 0; same < 6 && n < 240; n++) {
      await frame();
      const now = where();
      same = now === last ? same + 1 : 0;
      last = now;
    }
  });
}

/**
 * Two frames, after a style is added or taken away for a measurement. Without them a screenshot
 * can still show the frame before: measured here, the dark ground under the view controls was
 * missing on the screenshot taken straight after ".views" had been hidden and shown again.
 */
function twoFrames(page) {
  return page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );
}

async function open(browser, size, query, lang, reduced = true) {
  const context = await browser.newContext({
    ...SIZES[size],
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const name = `${query || "arrive"} ${lang} ${size}`;
  page.on(
    "console",
    (m) => m.type() === "error" && fail(name, `console: ${m.text()}`),
  );
  page.on("pageerror", (e) => fail(name, `error: ${e.message}`));
  // a request that the walk itself cut off by leaving the page is not a missing file
  page.on(
    "requestfailed",
    (r) =>
      r.failure()?.errorText !== "net::ERR_ABORTED" &&
      fail(name, `could not load ${r.url().split("/").slice(-2).join("/")}`),
  );
  page.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      fail(name, `could not load ${r.url().split("/").slice(-2).join("/")}`),
  );
  const q = [query, lang === "en" ? "lang=en" : ""].filter(Boolean).join("&");
  await page.goto(q ? `${page0}?${q}` : page0, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await settled(page);
  return { context, page };
}

async function check(page, name, size, moment, query, lang) {
  pages++;
  const m = await page.evaluate(measure);
  const touch = !!SIZES[size].hasTouch;
  const want = expected(query, lang);
  const context = {
    touch,
    moment,
    main: moment in MOMENTS || moment in ARM,
    want,
  };
  for (const what of judge(m, context)) fail(name, what);

  // The notices again at the end of the page: they stay on the screen while a long screen scrolls.
  if (m.vw >= 960 && m.scrollH > m.vh + 1) {
    await page.evaluate(() =>
      scrollTo(0, document.documentElement.scrollHeight),
    );
    const end = await page.evaluate(measure);
    for (const f of end.foot)
      if (f.top < 0 || f.bottom > end.vh)
        fail(
          name,
          `after scrolling the notice "${f.text}" is not whole on the screen`,
        );
    await page.evaluate(() => scrollTo(0, 0));
  }

  // Is the lit muscle on the picture? Counted on the screenshot, with everything but the model
  // hidden, and compared with the still that shows most of it.
  if (want.cam === "muscle" || want.cam === "two") {
    const tag = await page.addStyleTag({
      content:
        ".pins,.column,.top,.views,.stage-note,.type-sample,.shade{visibility:hidden!important}",
    });
    await twoFrames(page);
    const { data } = await sharp(await page.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    await tag.evaluate((el) => el.remove());
    await twoFrames(page);
    let red = 0;
    for (let i = 0; i < data.length; i += 3)
      if (isRed(data[i], data[i + 1], data[i + 2])) red++;
    const two = want.cam === "two";
    const kind = two ? "limb" : want.scope;
    // the still is drawn at this scale, and the screenshot has the pixels of the device
    const scale =
      (two ? m.frame.limbScale : m.frame.litScale) *
      SIZES[size].deviceScaleFactor;
    const seen = red / scale ** 2 / RED[kind].most;
    const said = two ? want.limbs.right.hidden : want.hidden;
    const words = two ? m.unseenCards[0] : m.viewsNote;
    const pct = `${Math.round(seen * 100)}% of the muscle is on the screenshot`;
    if (words && said === "fully" && seen > 0.02)
      fail(name, `the page says the muscle cannot be seen, and ${pct}`);
    if (words && said === "hardly" && (seen < 0.01 || seen > 0.6))
      fail(name, `the page says the muscle can hardly be seen, and ${pct}`);
    if (!words && seen < 0.25)
      fail(name, `the page says nothing, and only ${pct}`);
  }

  // Contrast against what is really behind the text: paint the text away and read the pixels.
  const tag = await page.addStyleTag({
    content:
      "*{transition:none!important;color:transparent!important;caret-color:transparent!important;text-decoration-color:transparent!important} svg,kbd,.pin-line,.oi,.pin-dot,.pin-ring,.pin-q{visibility:hidden!important} *::placeholder{color:transparent!important}",
  });
  await twoFrames(page);
  const shot = await page.screenshot({ fullPage: true });
  const { data, info } = await sharp(shot)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const k = info.width / m.vw;
  const at = (x, y) => {
    const i = (Math.round(y) * info.width + Math.round(x)) * 3;
    return lum([data[i], data[i + 1], data[i + 2]]);
  };
  for (const t of m.texts) {
    if (t.colour[3] === 0) continue;
    const x0 = Math.max(0, Math.floor(t.x * k));
    const x1 = Math.min(info.width, Math.ceil((t.x + t.w) * k));
    const y0 = Math.max(0, Math.floor(t.y * k));
    const y1 = Math.min(info.height, Math.ceil((t.y + t.h) * k));
    const fg = lum(t.colour);
    let worst = 99;
    for (let y = y0; y < y1; y += 2)
      for (let x = x0; x < x1; x += 2)
        worst = Math.min(worst, ratio(fg, at(x, y)));
    // large text may have 3:1 by the standard, but here it would mean that a title lies over
    // the model, so every text must reach 4.5:1
    if (worst < 4.5)
      fail(name, `contrast ${worst.toFixed(2)}:1 for "${t.text}"`);
    if (worst < lowest.text)
      Object.assign(lowest, { text: worst, where: `${name} "${t.text}"` });
  }
  // the line of the answer field is the only edge it has: 3:1 against the stage above it
  if (m.answer) {
    let worst = 99;
    const y = (m.answer.bottom + m.scrollY) * k;
    // the line is 1 px at the lower edge of the field: the row of pixels that holds it is found,
    // and compared with the stage 8 px above it
    for (
      let x = (m.answer.left + 6) * k;
      x < (m.answer.right - 6) * k;
      x += 8
    ) {
      let best = 1;
      for (let dy = -3; dy <= 1; dy++)
        best = Math.max(best, ratio(at(x, y + dy), at(x, y - 8 * k)));
      worst = Math.min(worst, best);
    }
    if (worst < 3)
      fail(name, `the answer line has ${worst.toFixed(2)}:1 against the stage`);
    lowest.line = Math.min(lowest.line, worst);
  }
  await tag.evaluate((el) => el.remove());
  await twoFrames(page);

  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  for (const v of axe.violations)
    fail(
      name,
      `axe ${v.id}: ${v.nodes
        .map((n) => n.target.join(" "))
        .slice(0, 3)
        .join(", ")}`,
    );
  return m;
}

async function pictures(browser) {
  if (!filter) await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const all = { ...MOMENTS, ...ARM, ...EXTRA, ...ARM_EXTRA };
  for (const [moment, query] of Object.entries(all)) {
    const main = moment in MOMENTS || moment in ARM;
    for (const lang of ["ru", "en"]) {
      for (const size of Object.keys(SIZES)) {
        const file = `${moment}--${lang}--${size}.jpg`;
        if (filter && !file.includes(filter)) continue;
        // the narrow fallback is opened for the five screens only
        if (size === "zoomed" && !main) continue;
        const { context, page } = await open(browser, size, query, lang);
        await check(page, file, size, moment, query, lang);
        if (KEPT.some((k) => k.test(file)))
          await keep(await page.screenshot(), join(out, file));
        await context.close();
      }
    }
  }
}

// The checks must see what they are for. Each thing that a screen must have is taken away or given
// the wrong name on purpose, and the judge must say so.
async function selfTest(browser) {
  const broken = async (query, size, fault, want) => {
    const { context, page } = await open(browser, size, query, "ru");
    if (typeof fault === "string") await page.addStyleTag({ content: fault });
    else await page.evaluate(fault);
    await twoFrames(page);
    const m = await page.evaluate(measure);
    const found = judge(m, {
      touch: !!SIZES[size].hasTouch,
      moment: "self-test",
      want: expected(query, "ru"),
    });
    if (!found.some((f) => want.test(f)))
      fail(
        "self-test",
        `a deliberate fault was not seen: ${want} (found: ${found.join("; ") || "nothing"})`,
      );
    await context.close();
  };
  const gone = (selector) => `${selector}{display:none!important}`;
  const renamed = (selector) => {
    // the page is given the selector as text, and writes another muscle's name there
    return new Function(
      `document.querySelector(${JSON.stringify(selector)}).textContent = "Дельтовидная мышца";`,
    );
  };
  await broken(
    "m=explore",
    "tablet",
    "#pin-explore .pin-label{position:fixed!important;right:40px!important;bottom:150px!important;translate:none!important}",
    /a name card lies over/,
  );
  await broken(
    "m=feedback",
    "tablet",
    ".pin-yours{left:calc(var(--ax) + 30px)!important}",
    /two cards lie over each other/,
  );
  await broken(
    "m=question",
    "tablet",
    ".quiet{min-width:0!important;width:26px!important;overflow:hidden}",
    /control narrower than 44px/,
  );
  await broken(
    "m=explore",
    "desktop",
    ".foot{position:relative!important;top:300px}",
    /the notice .* is not whole/,
  );
  // the solid button: taken away, and a second one
  for (const query of ["", "m=explore", "m=question", "m=feedback", "m=end"])
    await broken(
      query,
      "desktop",
      gone(".panel .btn-solid"),
      /0 solid buttons on the screen, and it must have 1/,
    );
  await broken(
    "m=feedback",
    "desktop",
    () =>
      document
        .querySelector('[data-panel="feedback"] .btn-line')
        .classList.add("btn-solid"),
    /2 solid buttons on the screen/,
  );
  await broken(
    "m=feedback",
    "desktop",
    renamed('[data-panel="feedback"] .btn-solid span'),
    /the solid button reads "Дельтовидная мышца"/,
  );
  await broken(
    "m=end&end=early",
    "desktop",
    () => {
      document.querySelector("#end-main-text").textContent =
        "Посмотреть ошибки";
    },
    /the solid button reads "Посмотреть ошибки", and on this screen it is "Продолжить занятие"/,
  );
  // the names: taken away, and given the name of another muscle
  await broken(
    "m=explore",
    "desktop",
    gone(".names"),
    /the three names are missing/,
  );
  await broken(
    "m=feedback",
    "desktop",
    gone(".names"),
    /the three names are missing/,
  );
  await broken(
    "m=explore",
    "desktop",
    renamed('[data-panel="explore"] .names h1'),
    /the title is "Дельтовидная мышца"/,
  );
  await broken(
    "m=feedback",
    "desktop",
    renamed('[data-panel="feedback"] .name-latin [lang="la"]'),
    /the Latin name is "Дельтовидная мышца"/,
  );
  await broken(
    "m=question",
    "desktop",
    () => {
      const b = document.querySelector("#pin-explore b");
      document.querySelector('[data-panel="question"] h1').append(b);
    },
    /a question shows the name/,
  );
  // the pin of one muscle: taken away, the wrong name, off its muscle, off its line
  await broken(
    "m=explore",
    "desktop",
    gone("#pin-explore"),
    /name cards seen: none/,
  );
  await broken(
    "m=explore",
    "desktop",
    renamed("#pin-explore b"),
    /the name card says "Дельтовидная мышца/,
  );
  await broken(
    "m=explore",
    "desktop",
    "#pin-explore{translate:0 60px!important}",
    /the dot of the name card is at/,
  );
  await broken(
    "m=explore",
    "desktop",
    gone("#pin-explore .pin-line"),
    /the name card has no dot or no line/,
  );
  await broken(
    "m=explore",
    "desktop",
    "#pin-explore .pin-line{width:20px!important}",
    /the line of the name card is 20px long/,
  );
  await broken(
    "m=question",
    "desktop",
    gone(".pin-question"),
    /the ring of a question is seen 0 times/,
  );
  // a pin for a muscle that cannot be seen
  await broken(
    "m=explore&view=right",
    "desktop",
    () => {
      document.documentElement.dataset.pin = "card";
    },
    /name cards seen: explore; this screen must show: none/,
  );
  // the two cards of a comparison, each by itself
  for (const [card, name] of [
    ["right", "the right answer"],
    ["yours", "the learner's answer"],
  ]) {
    await broken(
      "m=feedback",
      "desktop",
      gone(`.pin-${card} .pin-cap`),
      new RegExp(`name cards seen: ${card === "right" ? "yours" : "right"};`),
    );
    await broken(
      "m=feedback",
      "desktop",
      renamed(`.pin-${card} b`),
      new RegExp(`the card of ${name} says "Дельтовидная мышца`),
    );
    await broken(
      "m=feedback",
      "desktop",
      gone(`.pin-${card} .pin-line`),
      new RegExp(`the card of ${name} has no dot or no line`),
    );
    await broken(
      "m=feedback",
      "desktop",
      `.pin-${card}{translate:24px 0!important}`,
      new RegExp(`the dot of the card of ${name} is at`),
    );
  }
  // the second limb: another scale, and under the view controls
  await broken(
    "m=feedback",
    "desktop",
    "[data-compare] .cam-b{--s:calc(var(--zoom-two) * 1.3)!important}",
    /the height of the second limb's frame/,
  );
  await broken(
    "m=feedback",
    "tablet",
    "[data-compare] .cam-b{--px:calc(var(--b2x) + 70px)!important}",
    /the second muscle (lies in the dark under|is closer than 12px to) the view controls/,
  );
  // a muscle that cannot be seen while the model loads: the words must stay
  await broken(
    "m=question&view=right&state=loading",
    "desktop",
    () => {
      document.querySelector("#views-note").textContent = "";
    },
    /beside the view controls stands ""/,
  );
  await broken(
    "m=question&view=right&state=error",
    "desktop",
    gone(".stage-note"),
    /the note on the stage is missing/,
  );
  // a word broken in a card and in a title
  await broken(
    "m=explore",
    "desktop",
    "#pin-explore .pin-label{grid-template-columns:60px!important}",
    /is broken inside a word/,
  );
  await broken(
    "m=explore&state=sample&id=ta2-2156",
    "tablet",
    '[data-panel="explore"] h1{font-size:96px!important;overflow-wrap:anywhere!important}',
    /is broken inside a word/,
  );
  // feedback: a muscle shown for a name that several share, and a promise that is not true
  await broken(
    "m=feedback&named=ta2-2532,ta2-2685",
    "desktop",
    () => {
      document.documentElement.dataset.named = "one";
    },
    /"You named" is shown for an answer that names no single muscle/,
  );
  await broken(
    "m=feedback&result=skip&n=18&fix=2&tries=11",
    "desktop",
    () => {
      document.querySelector("#again").textContent =
        "Спросим ещё раз в конце занятия.";
    },
    /the last line is "Спросим ещё раз в конце занятия\."/,
  );
}

// One learner's way through the screens, with keys only, in one language.
async function keyboard(browser, lang) {
  const where = `keyboard ${lang}`;
  const ru = lang === "ru";
  const { context, page } = await open(browser, "desktop", "", lang);
  const data = (k) =>
    page.evaluate((key) => document.documentElement.dataset[key] ?? "", k);
  const at = () => data("m");
  const view = () => data("view");
  const focus = () =>
    page.evaluate(
      () =>
        document.activeElement?.id ||
        document.activeElement?.innerText?.trim().slice(0, 24),
    );
  const h1 = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll(".panel h1")].find((h) => h.offsetParent)
          ?.textContent ?? "",
    );
  const expect = async (what, got, want) => {
    const value = await got;
    if (value !== want)
      fail(where, `${what}: expected "${want}", got "${value}"`);
  };
  const name = (id) => RECORDS.get(id)[lang];
  const click = (selector) =>
    page
      .locator(selector)
      .click({ timeout: 2000 })
      .catch(() => fail(where, `"${selector}" cannot be clicked`));

  // the skip link is the first stop, and it works
  await page.keyboard.press("Tab");
  await expect(
    "first Tab stop",
    focus(),
    ru ? "К содержанию" : "Skip to content",
  );
  await page.keyboard.press("Enter");
  await expect("the skip link moves the focus", focus(), "main");
  await expect("the skip link changes no screen", at(), "arrive");
  await page.keyboard.press("Tab");
  if (!(await page.evaluate(() => !!document.activeElement.closest("main"))))
    fail(where, "after the skip link the next stop is not in the content");

  // Enter starts the session when no control has the focus
  await page.reload();
  await page.keyboard.press("Enter");
  await expect("Enter starts the session", at(), "question");
  await page.goto(page0 + (ru ? "" : "?lang=en"));
  await page.evaluate(() => document.fonts.ready);

  // every control can be reached and shows a focus ring
  await page.keyboard.press("Tab");
  const stops = [];
  for (let i = 0; i < 18; i++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(() => {
      const active = document.activeElement;
      const el = active.closest("label") ?? active;
      if (active === document.body) return { name: "", ring: true }; // past the last stop
      const st = getComputedStyle(el);
      const ring =
        st.outlineStyle !== "none" && Number.parseFloat(st.outlineWidth) >= 2;
      const own =
        el.matches(".answer input, .search input") || !!el.closest(".search");
      return {
        name: (el.innerText || el.getAttribute("aria-label") || el.id)
          .trim()
          .slice(0, 24),
        ring: ring || own,
      };
    });
    stops.push(s.name);
    if (!s.ring) fail(where, `no visible focus on "${s.name}"`);
  }
  for (const need of ru
    ? [
        "Начать занятие",
        "Открыть атлас",
        "Спереди",
        "Ярче",
        "Сообщить об ошибке",
        "Авторы модели",
      ]
    : [
        "Start the session",
        "Open the atlas",
        "Front",
        "Brighter",
        "Report an error",
        "Credits",
      ])
    if (!stops.some((s) => s.startsWith(need)))
      fail(where, `Tab does not reach "${need}" (${stops.join(" | ")})`);

  await page.keyboard.press("2");
  await expect("key 2", view(), "back");
  await page.keyboard.press("r");
  await expect("key R", view(), "front");
  await page.keyboard.press("Shift+ArrowRight");
  await expect("Shift and the right arrow turn the model", view(), "left");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect("Shift and the left arrow turn it back", view(), "front");

  // search: a closed list holds nothing, and the muscle chosen is the muscle shown
  const options = () => page.locator("#q-list [data-id]").count();
  await page.keyboard.press("/");
  await expect("key /", focus(), "q");
  await page.keyboard.press("Enter");
  await expect("Enter in the empty search does nothing", at(), "arrive");
  await page.keyboard.type(ru ? "плечев" : "brachi");
  if ((await options()) < 2) fail(where, "the search finds too little");
  await page.keyboard.press("Escape");
  if ((await options()) !== 0 || !(await page.locator("#q-list").isHidden()))
    fail(where, "after Esc the list of results still holds muscles");
  await expect("Esc in the search changes no screen", at(), "arrive");
  // back in the field, the list that was closed is not there to choose from
  await page.keyboard.press("/");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect("a closed list gives nothing to choose", at(), "arrive");
  await page.keyboard.type(ru ? "плечев" : "brachi");
  if ((await options()) < 2) fail(where, "the search does not open again");
  // walk to the brachialis muscle, whatever its place in the list
  const ids = await page
    .locator("#q-list [data-id]")
    .evaluateAll((els) => els.map((e) => e.dataset.id));
  for (let i = 0; i <= ids.indexOf(MIXUP); i++)
    await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect("search, Enter", at(), "explore");
  await expect(
    "the search opens the muscle that was chosen",
    h1(),
    name(MIXUP),
  );
  await expect("a muscle without a picture gets no pin", data("pin"), "");
  await page.keyboard.press("n");
  const list = [...RECORDS.keys()];
  await expect(
    "key N goes to the next muscle",
    h1(),
    name(list[list.indexOf(MIXUP) + 1]),
  );
  await page.keyboard.press("p");
  await page.keyboard.press("p");
  await expect("key P goes back", h1(), name(list[list.indexOf(MIXUP) - 1]));
  // the same two steps by pointer, for a learner without keys
  await click("#step-next");
  await expect("the button Next muscle", h1(), name(MIXUP));
  await click('[data-step="prev"]');
  await expect(
    "the button Previous muscle",
    h1(),
    name(list[list.indexOf(MIXUP) - 1]),
  );
  await page.keyboard.press("3");
  await expect("key 3 in the atlas", view(), "left");
  await page.keyboard.press("Escape");
  await expect("Esc clears the selection", at(), "arrive");
  await expect("Esc brings the front view back", view(), "front");

  // the atlas, the question and the five kinds of feedback
  await page.locator('[data-panel="arrive"] [data-go="explore"]').focus();
  await page.keyboard.press("Enter");
  await expect("Open the atlas", at(), "explore");
  await expect(
    "the atlas opens on the muscle with pictures",
    h1(),
    name(ASKED),
  );
  await page.keyboard.press("t");
  await expect("key T", at(), "question");
  await expect("the answer line has the focus", focus(), "answer");
  await expect(
    "key T is not typed into the answer",
    page.locator("#answer").inputValue(),
    "",
  );
  await page.keyboard.press("4");
  await expect("key 4 while answering", view(), "right");
  await page.keyboard.press("1");
  await page.keyboard.press("Enter");
  await expect("an empty answer is not sent", at(), "question");
  const shown = (selector) =>
    page.evaluate((s) => {
      const el = document.querySelector(s);
      return el?.offsetParent ? el.textContent.trim().replace(/\s+/g, " ") : "";
    }, selector);
  const elsewhere = ru ? "en" : "ru";
  await expect(
    "an empty answer gets its words",
    shown("#answer-need"),
    WORDS[lang].need,
  );
  // the words follow the page language, and go when the learner writes
  await click(`.lang [data-lang="${elsewhere}"]`);
  await expect(
    "the words about an empty answer follow the language",
    shown("#answer-need"),
    WORDS[elsewhere].need,
  );
  await click(`.lang [data-lang="${lang}"]`);
  await expect("and follow it back", shown("#answer-need"), WORDS[lang].need);
  await page.locator("#answer").focus();
  await page.keyboard.type("x");
  await expect("writing takes the words away", shown("#answer-need"), "");
  await page.keyboard.press("Backspace");
  const answers = [
    [ru ? "плечевая мышца" : "Brachialis muscle", "other", "1"],
    ["Biceps brachii", "right", ""],
    ["m. biceps brachii", "right", ""],
    [ru ? "двуглавая" : "biceps", "nearly", ""],
    ["xyz", "unknown", ""],
    [ru ? "Дельтовидная мышца" : "Deltoid muscle", "other", ""],
  ];
  for (const [typed, result, compare] of answers) {
    await page.keyboard.type(typed);
    await page.keyboard.press("Enter");
    await expect(`"${typed}" is answered`, at(), "feedback");
    await expect(`the result of "${typed}"`, data("result"), result);
    await expect(`the comparison after "${typed}"`, data("compare"), compare);
    await expect("the title stays the asked muscle", h1(), name(ASKED));
    await page.goto(`${page0}?m=question${ru ? "" : "&lang=en"}`);
    await page.evaluate(() => document.fonts.ready);
    await expect("the next question is open", at(), "question");
    await page.locator("#answer").focus();
  }
  await page.locator('[data-answer="skip"]').focus();
  await page.keyboard.press("Enter");
  await expect('"I don\'t remember"', data("result"), "skip");

  const en = ru ? "" : "&lang=en";
  const go = async (query) => {
    await page.goto(`${page0}?${query}${en}`);
    await page.evaluate(() => document.fonts.ready);
  };
  const answer = async (typed) => {
    await page.locator("#answer").focus();
    await page.keyboard.type(typed);
    await page.keyboard.press("Enter");
    await expect(`"${typed}" is answered`, at(), "feedback");
  };
  // what the screen says about the answer, read again after a reload: it must be the same
  const told = () =>
    page.evaluate(() => {
      const seen = (s) => {
        const el = document.querySelector(s);
        return el?.offsetParent
          ? el.textContent.trim().replace(/\s+/g, " ")
          : "";
      };
      const d = document.documentElement.dataset;
      return [
        d.result,
        d.named,
        d.compare ?? "",
        seen("#verdict-more"),
        seen(".mix-name"),
        seen("#mix-note"),
        seen('[data-panel="feedback"] h1'),
        document.querySelectorAll(".pins .pin-label b").length,
      ].join(" | ");
    });
  const same = async (what, want) => {
    await expect(what, told(), want);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await expect(`${what}, after a reload`, told(), want);
  };

  // a name that two muscles share: the learner's words, and no muscle picked
  await go("m=question");
  await answer(ru ? "Червеобразные мышцы" : "mm. lumbricales");
  await same(
    "a name of two muscles",
    [
      "other",
      "several",
      "",
      words(lang, "several", 2),
      "",
      "",
      name(ASKED),
      await page.locator(".pins .pin-label b").count(),
    ].join(" | "),
  );
  if (
    !(await shown("#verdict-said")).includes(
      ru ? "Червеобразные" : "lumbricales",
    )
  )
    fail(where, "a name of two muscles: the learner's words are not shown");
  // an answer from another region, while one region is learned
  const thigh = RECORDS.get("ta2-2638");
  await go("scope=arm&m=question");
  await answer(thigh[lang]);
  await same(
    "an answer from another region",
    [
      "other",
      "one",
      "",
      "",
      thigh[lang],
      WORDS[lang].elsewhere,
      name(ASKED),
      await page.locator(".pins .pin-label b").count(),
    ].join(" | "),
  );
  // an ID that the records do not have is no muscle, and not the pictured sample either
  for (const query of [
    "m=feedback&named=ta2-0000",
    "scope=arm&m=feedback&named=x",
  ]) {
    await go(query);
    await expect(`"${query}" names nothing`, data("result"), "unknown");
    await expect(`"${query}" compares nothing`, data("compare"), "");
    await expect(`"${query}" shows no other muscle`, shown(".mix-name"), "");
  }

  // a whole session: the last two questions, the corrections, the end
  await page.goto(page0 + (ru ? "" : "?lang=en"));
  await page.evaluate(() => document.fonts.ready);
  await page.keyboard.press("Enter");
  await expect("a question of the session", at(), "question");
  await expect(
    "it is question 17",
    shown("[data-panel='question'] [data-progress-text]"),
    words(lang, "progress", 17),
  );
  await answer("Biceps brachii");
  await page.keyboard.press("Enter");
  await expect(
    "the last question",
    shown("[data-panel='question'] [data-progress-text]"),
    words(lang, "progress", 18),
  );
  await answer("xyz");
  await expect(
    "a miss is asked again",
    shown("#again"),
    WORDS[lang].againWrong,
  );
  await page.keyboard.press("Enter");
  await expect(
    "after the last question come the corrections",
    at(),
    "question",
  );
  await expect("the corrections say so", data("phase"), "fix");
  await expect(
    "three misses wait",
    shown("[data-panel='question'] [data-progress-text]"),
    words(lang, "progressFix", 3),
  );
  await answer("xyz");
  await expect(
    "a missed correction comes once more",
    shown("#again"),
    WORDS[lang].againOnceMore,
  );
  await page.keyboard.press("Enter");
  await expect(
    "a missed correction stays on the list",
    shown("[data-panel='question'] [data-progress-text]"),
    words(lang, "progressFix", 3),
  );
  for (const left of [2, 1, 0]) {
    await answer("Biceps brachii");
    await expect(
      "a right correction says so",
      shown("#again"),
      WORDS[lang].againFixed,
    );
    await page.keyboard.press("Enter");
    if (left)
      await expect(
        "a right correction leaves the list",
        shown("[data-panel='question'] [data-progress-text]"),
        words(lang, "progressFix", left),
      );
  }
  await expect("after the corrections the session ends", at(), "end");
  await expect("the end is a finished session", data("end"), "done");
  await expect("nothing is put off", shown("#end-over"), "");
  await page.keyboard.press("Enter");
  await expect("Enter at the end opens what was missed", at(), "explore");
  // the limit of the day: the promise changes, and the end says what is left
  await go("m=feedback&result=skip&n=18&fix=2&tries=11");
  await expect(
    "at the limit nothing is promised for today",
    shown("#again"),
    WORDS[lang].againLater,
  );
  await page.keyboard.press("Enter");
  await expect("the limit ends the corrections", at(), "end");
  await expect(
    "the end says what was put off",
    shown("#end-over"),
    words(lang, "over", 2),
  );
  await go("m=feedback&result=skip&n=18&tries=12");
  await expect(
    "with no attempt left a miss is not promised",
    shown("#again"),
    WORDS[lang].againLater,
  );
  await page.keyboard.press("Enter");
  await expect("and the session ends without corrections", at(), "end");
  await expect(
    "with all three put off",
    shown("#end-over"),
    words(lang, "over", 3),
  );

  // "End" from a question: the open question does not count
  await go("m=question&n=7");
  await page.locator('[data-panel="question"] button[data-end]').focus();
  await page.keyboard.press("Enter");
  await expect("End leads to the end screen", at(), "end");
  await expect(
    "and says that the session was left early",
    data("end"),
    "early",
  );
  await expect(
    "six answers count",
    shown("#end-strong"),
    words(lang, "answered", 6),
  );
  await page.keyboard.press("Enter");
  await expect("Enter goes on with the session", at(), "question");
  await expect(
    "with the question that was left",
    shown("[data-panel='question'] [data-progress-text]"),
    words(lang, "progress", 7),
  );
  // "End" from the feedback: the graded answer counts, and the next question follows
  await go("m=feedback&result=right&n=7");
  await page.locator('[data-panel="feedback"] button[data-end]').focus();
  await page.keyboard.press("Enter");
  await expect("End from the feedback", data("end"), "early");
  await expect(
    "seven answers count",
    shown("#end-strong"),
    words(lang, "answered", 7),
  );
  await page.reload();
  await expect(
    "a reload keeps the count",
    shown("#end-strong"),
    words(lang, "answered", 7),
  );
  await page.keyboard.press("Enter");
  await expect(
    "the session goes on with the next question",
    shown("[data-panel='question'] [data-progress-text]"),
    words(lang, "progress", 8),
  );
  // "End" from the feedback of the last question: nothing is left to go on with
  await go("m=feedback&result=skip&n=18");
  await page.locator('[data-panel="feedback"] button[data-end]').focus();
  await page.keyboard.press("Enter");
  await expect(
    "End after the last answer leads to the corrections",
    data("phase"),
    "fix",
  );
  await page.locator('[data-panel="question"] button[data-end]').focus();
  await page.keyboard.press("Enter");
  await expect("End in the corrections ends the session", data("end"), "done");
  await expect(
    "and the misses are put off",
    shown("#end-over"),
    words(lang, "over", 3),
  );

  // one region: the search stays in it
  await page.goto(`${page0}?scope=arm${ru ? "" : "&lang=en"}`);
  await page.keyboard.press("/");
  await page.keyboard.type(ru ? "губ" : "lip");
  if ((await options()) !== 0)
    fail(where, "with one region the search finds a muscle of the face");
  await context.close();
}

// A long list of results in a low window: it ends inside the window, scrolls, and keeps the
// active row in sight.
async function searchList(browser, lang, size) {
  const where = `search list ${lang} ${size}`;
  const { context, page } = await open(browser, size, "", lang);
  const list = () =>
    page.evaluate(() => {
      const l = document.querySelector("#q-list");
      const r = l.getBoundingClientRect();
      const rows = [...l.querySelectorAll("[data-id]")];
      const active = l.querySelector('[aria-selected="true"]');
      const a = active?.getBoundingClientRect();
      return {
        rows: rows.length,
        bottom: r.bottom,
        window: innerHeight,
        scrolls: l.scrollHeight > l.clientHeight + 1,
        active: rows.indexOf(active),
        inSight: a ? a.top >= r.top - 1 && a.bottom <= r.bottom + 1 : false,
        owner: document
          .querySelector("#q")
          .getAttribute("aria-activedescendant"),
        id: active?.id ?? null,
      };
    });
  await page.locator("#q").focus();
  await page.keyboard.type("intertrans");
  let s = await list();
  // at 200% zoom the six rows are longer than the window is high: there the list must scroll
  if (s.rows < 6 || (size === "zoomed" && !s.scrolls))
    fail(
      where,
      `the test needs a list longer than the window (${s.rows} rows)`,
    );
  if (s.bottom > s.window)
    fail(
      where,
      `the list ends at ${Math.round(s.bottom)}, below the window of ${s.window}`,
    );
  if (s.active !== -1 || s.owner !== null)
    fail(where, "a new list already has an active row");
  const rows = s.rows;
  await page.keyboard.press("ArrowUp");
  s = await list();
  if (s.active !== rows - 1)
    fail(
      where,
      `the first ArrowUp goes to row ${s.active + 1} of ${rows}, not to the last`,
    );
  if (!s.inSight) fail(where, "the last row is active and not in sight");
  if (s.owner !== s.id) fail(where, "the field does not name the active row");
  await page.keyboard.press("ArrowDown");
  for (let i = 0; i < rows; i++) {
    s = await list();
    if (s.active !== i)
      fail(where, `ArrowDown is at row ${s.active + 1}, not ${i + 1}`);
    if (!s.inSight) fail(where, `row ${i + 1} is active and not in sight`);
    await page.keyboard.press("ArrowDown");
  }
  // a new list forgets the row of the old one
  await page.keyboard.type("v");
  s = await list();
  if (s.active !== -1 || s.owner !== null)
    fail(
      where,
      "after more letters the field still names a row of the old list",
    );
  if (s.bottom > s.window)
    fail(where, "the shorter list ends below the window");
  await page.keyboard.press("ArrowDown");
  s = await list();
  if (s.active !== 0)
    fail(where, "the first ArrowDown does not go to the first row");
  await context.close();
}

// Every name of the records, as a type sample: the title and the three kinds of card, read letter
// by letter. The sample is walked with the key N, from the first record to the last.
async function everyName(browser, lang, size) {
  const ids = [...RECORDS.keys()];
  const query = (id) => `m=explore&state=sample&id=${id}`;
  const { context, page } = await open(browser, size, query(ids[0]), lang);
  for (const id of ids) {
    const where = `every name ${lang} ${size} ${id}`;
    const m = await page.evaluate(measure);
    // the address leaves out the muscle that it opens by itself
    const shownId =
      new URLSearchParams(new URL(page.url()).search).get("id") ?? ASKED;
    if (shownId !== id) {
      fail(where, `the walk is at ${shownId}`);
      break;
    }
    pages++;
    for (const what of judge(m, {
      touch: !!SIZES[size].hasTouch,
      moment: "every-name",
      want: expected(query(id), lang),
    }))
      fail(where, what);
    await page.keyboard.press("n");
    // the new title is set and fitted over the next frames
    await twoFrames(page);
    await twoFrames(page);
  }
  await context.close();
}

// The move of the camera: it runs, it can be turned back half way, and it is off on request.
async function motion(browser) {
  const still = await open(browser, "desktop", "", "ru", true);
  const slow = await still.page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .filter((el) =>
        `${getComputedStyle(el).transitionDuration},${getComputedStyle(el).animationDuration}`
          .split(",")
          .some((x) => Number.parseFloat(x) > 0.001),
      )
      .map((el) => el.className || el.tagName)
      .slice(0, 5),
  );
  if (slow.length)
    fail("motion", `reduced motion still animates: ${slow.join(", ")}`);
  const height = () =>
    still.page.evaluate(
      () => document.querySelector(".cam-a").getBoundingClientRect().height,
    );
  await still.page.locator('[data-panel="arrive"] [data-go="explore"]').click();
  // 150 ms later the camera must be at its goal, with no way in between: the browser needs a few
  // frames, because the values that the move is built from change one after another
  await still.page.waitForTimeout(150);
  const soon = await height();
  await still.page.waitForTimeout(900);
  if (Math.abs((await height()) - soon) > 1)
    fail("motion", "with reduced motion the camera does not jump to its goal");
  await still.context.close();

  const { context, page } = await open(browser, "desktop", "", "ru", false);
  const top = () =>
    page.evaluate(
      () => document.querySelector(".cam-a").getBoundingClientRect().height,
    );
  await page.waitForTimeout(900); // the first picture has settled
  const rest = await top();
  const frames = [];
  await page.locator('[data-panel="arrive"] [data-go="explore"]').click();
  for (const ms of [0, 90, 200, 380, 900]) {
    await page.waitForTimeout(ms - (frames.at(-1)?.ms ?? 0));
    frames.push({ ms, h: await top(), shot: await page.screenshot() });
  }
  const end = frames.at(-1).h;
  if (!(frames[1].h > rest && frames[1].h < end))
    fail("motion", "the camera does not move through the middle");
  if ((frames[2].h - rest) / (end - rest) < 0.6)
    fail("motion", "the camera is slow: under 60% of the way after 200ms");
  // turn back half way: the picture must go on from where it is
  await page.keyboard.press("Escape");
  await page.locator('[data-panel="arrive"] [data-go="explore"]').click();
  await page.waitForTimeout(120);
  const mid = await top();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(34);
  const after = await top();
  if (Math.abs(after - mid) > (end - rest) * 0.35)
    fail("motion", "the camera jumps when it is turned back");
  await page.waitForTimeout(900);
  if (Math.abs((await top()) - rest) > 1)
    fail("motion", "the camera does not come back to the whole body");

  if (!filter && !walkOnly) {
    const w = 480;
    const strip = await Promise.all(
      frames.map((f) => sharp(f.shot).resize(w).toBuffer()),
    );
    await sharp({
      create: {
        width: w * strip.length,
        height: 300,
        channels: 3,
        background: "#0e0c0b",
      },
    })
      .composite(strip.map((input, i) => ({ input, left: i * w, top: 0 })))
      .jpeg(JPEG)
      .toFile(join(out, "transition--body-to-muscle--0-90-200-380-900ms.jpg"));
  }
  await context.close();
}

// names.js must hold what make-names.mjs takes from the records today. The data is compared and
// not the bytes, because the formatter rewrites the file.
{
  const page = {};
  new Function("window", await readFile(join(here, "names.js"), "utf8"))(page);
  if (
    JSON.stringify(page.STAGE_NAMES) !== JSON.stringify([...RECORDS.values()])
  )
    fail(
      "names",
      "names.js differs from the records: run node docs/design/stage/make-names.mjs",
    );
}

const browser = await chromium.launch();
if (!filter) await selfTest(browser);
if (!walkOnly) await pictures(browser);
if (!filter) {
  for (const lang of ["ru", "en"]) {
    await keyboard(browser, lang);
    await searchList(browser, lang, "short");
    await searchList(browser, lang, "zoomed");
    await everyName(browser, lang, "tablet");
    await everyName(browser, lang, "desktop");
  }
  await motion(browser);
}
await browser.close();
server.close();

const range = (list) =>
  list.length
    ? `${(Math.min(...list) * 100).toFixed(1)} to ${(Math.max(...list) * 100).toFixed(1)}%`
    : "not opened";
console.log(`${pages} pages checked`);
console.log(
  `${(await readdir(out)).length} pictures in docs/design/stage/screenshots`,
);
console.log(
  `lowest text contrast measured: ${lowest.text.toFixed(2)}:1 at ${lowest.where}`,
);
if (lowest.line < 99)
  console.log(
    `the answer line against the stage: ${lowest.line.toFixed(2)}:1 at least`,
  );
console.log(
  `share of the stage height: a chosen muscle ${range(shares.muscle)}, the model at rest ${range(shares.rest)}; in a comparison the asked muscle ${range(shares.two)} and the second ${range(shares.second)}`,
);
console.log(
  `at 200% zoom, share of the band: a chosen muscle ${range(shares.band)}`,
);
if (problems.length) {
  const unique = [...new Set(problems)];
  console.error(`\n${unique.length} problems:\n${unique.join("\n")}`);
  process.exit(1);
}
console.log("no problems found");
