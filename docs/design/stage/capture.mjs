// Checks the stage prototype and takes its pictures.
// Run from the repository root: node docs/design/stage/capture.mjs [filter]
// The filter is any part of a picture name, for example "explore" or "--en--tablet". With a filter
// the keyboard and motion checks are skipped.
//
// Every moment is opened in both languages at eight sizes, from 1024 px wide: desktops, small
// windows, and tablets held sideways with touch. Phones are postponed and are not opened. The
// narrow layout is opened once, as a desktop zoomed to 200%. The script fails when:
// - a page logs an error, asks for a file it cannot get, or scrolls sideways;
// - axe finds an accessibility violation;
// - text is smaller than 14px, leaves the screen sideways, or has less than AA contrast against
//   the pixels that are really behind it (the stage and the body included). Large text must reach
//   4.5:1 as well, so that no title lies over the model;
// - with touch a control is smaller than 44px or a key hint is shown;
// - the main button is below the first screen;
// - the name card of a muscle or a note on the stage lies over the text or the view controls, or
//   leaves the screen;
// - the placeholder of the search field does not fit in it;
// - the model at rest is under 85% of the free height, or the lit muscle is outside 35 to 45% of it;
// - the body is not visible when the page is zoomed to 200%;
// - a keyboard route does not work, or motion is not switched off when the system asks for that.
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("astro/package.json"))("sharp");

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "screenshots");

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
const filter = process.argv[2] ?? "";

const MOMENTS = {
  "1-arrive": "",
  "2-explore": "m=explore",
  "3-question": "m=question",
  "4-feedback": "m=feedback",
};
// the same four moments when only the shoulder and arm are ready, which is what the app has today
const ARM = {
  "arm--1-arrive": "scope=arm",
  "arm--2-explore": "scope=arm&m=explore",
  "arm--3-question": "scope=arm&m=question",
  "arm--4-feedback": "scope=arm&m=feedback",
};
const EXTRA = {
  "2-explore--long-name": "m=explore&long=1",
  "4-feedback--long-name": "m=feedback&long=1",
  "4-feedback--correct": "m=feedback&result=right",
  "2-explore--view-left": "m=explore&view=left",
  "2-explore--view-back": "m=explore&view=back",
  "4-feedback--view-left": "m=feedback&view=left",
  "2-explore--brighter": "m=explore&bright=1",
  "state--loading": "state=loading",
  "state--error": "state=error",
  "state--no-3d-shape": "m=explore&state=noshape&long=1",
  "state--nothing-due": "state=empty",
};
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
  // 1440 x 900 zoomed to 200%
  zoomed: { viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 },
};
const PICTURED = ["desktop", "wide", "tablet"];

// The pictures are kept as JPEG so that the repository stays light. The checks read the PNG.
const JPEG = { quality: 84, mozjpeg: true, chromaSubsampling: "4:4:4" };
// Every moment is checked at every size, but only the pictures that the spec and a review need
// are kept: Russian at 1440 px, the main moments at 1024 px with touch, and a few in English.
const KEPT = [
  /^(?!arm--3)[\w-]+--ru--desktop\.jpg$/,
  /^[1-4]-[a-z]+--ru--tablet\.jpg$/,
  /^(arm--2-explore|4-feedback--long-name|2-explore--view-back|state--error)--ru--tablet\.jpg$/,
  /^(2-explore|4-feedback)--en--(desktop|tablet)\.jpg$/,
  /^2-explore--ru--wide\.jpg$/,
];
const keep = (shot, file) => sharp(shot).jpeg(JPEG).toFile(file);

const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);
const lowest = { text: 99, where: "" };
const shares = [];

const lin = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// What the page reports about itself, measured in the page.
function measure() {
  const vw = innerWidth;
  const vh = innerHeight;
  const seen = (el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return (
      s.visibility !== "hidden" &&
      s.display !== "none" &&
      Number(s.opacity) > 0.05 &&
      r.width > 0 &&
      r.height > 0
    );
  };
  const shown = (el) => {
    for (let e = el; e; e = e.parentElement) if (!seen(e)) return false;
    return true;
  };
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (
      !n.textContent.trim() ||
      !shown(el) ||
      el.closest(".sr, .skip, option, script")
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
      weight: Number(s.fontWeight),
      colour,
      solid: !!el.closest(".btn-solid"),
      key: el.tagName === "KBD",
      inMain: !!el.closest("main"),
      inViews: !!el.closest(".views"),
      inCard: !!el.closest(".pin-label"),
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
    .filter(shown)
    .map((el) => {
      // a radio button is pressed through its label
      const box = el.closest("label") ?? el;
      const r = box.getBoundingClientRect();
      return {
        name: (
          box.innerText ||
          el.innerText ||
          el.getAttribute("aria-label") ||
          el.id ||
          el.tagName
        )
          .trim()
          .slice(0, 30),
        inline: el.matches(".foot a"),
        inViews: !!el.closest(".views"),
        w: r.width,
        h: r.height,
        top: r.top + scrollY,
        left: r.left,
        right: r.right,
        bottom: r.bottom + scrollY,
      };
    });
  // the name cards on the stage, and whether the placeholder of the search field fits
  const cards = [...document.querySelectorAll(".pin-label, .stage-note")]
    .filter(shown)
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    });
  const q = document.querySelector("#q");
  const qs = getComputedStyle(q);
  const pen = document.createElement("canvas").getContext("2d");
  pen.font = `${qs.fontWeight} ${qs.fontSize} ${qs.fontFamily}`;
  const placeholder = {
    text: q.placeholder,
    need: pen.measureText(q.placeholder).width,
    room: q.clientWidth,
  };
  const cam = document.querySelector(".cam-a").getBoundingClientRect();
  const stage = document.querySelector(".stage").getBoundingClientRect();
  const main = [...document.querySelectorAll(".panel .btn-solid")]
    .filter(shown)[0]
    ?.getBoundingClientRect();
  const head = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--head"),
  );
  const data = document.documentElement.dataset;
  const P = window.STAGE_PICTURES;
  const view = P[data.scope].views[data.view];
  return {
    // heights as shares of the camera frame: what stands at rest, and the lit muscle
    restShare: view.region ? view.region[3] : P.frame.floor - P.frame.head,
    litShare: view.hidden ? 0 : view.size[1],
    scope: data.scope,
    vw,
    vh,
    scrollW: document.documentElement.scrollWidth,
    texts,
    controls,
    cards,
    placeholder,
    cam: { x: cam.left, y: cam.top + scrollY, w: cam.width, h: cam.height },
    stage: {
      x: stage.left,
      y: stage.top + scrollY,
      w: stage.width,
      h: stage.height,
    },
    free: stage.height - head,
    mainBottom: main ? main.bottom + scrollY : null,
  };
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
  page.on("requestfailed", (r) =>
    fail(name, `could not load ${r.url().split("/").slice(-2).join("/")}`),
  );
  const q = [query, lang === "en" ? "lang=en" : ""].filter(Boolean).join("&");
  await page.goto(q ? `${page0}?${q}` : page0, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
  return { context, page };
}

async function check(page, name, size, moment) {
  const m = await page.evaluate(measure);
  const touch = !!SIZES[size].hasTouch;
  if (m.scrollW > m.vw + 1)
    fail(name, `scrolls sideways (${m.scrollW} > ${m.vw})`);

  for (const t of m.texts) {
    if (t.size < 14) fail(name, `text under 14px: "${t.text}" ${t.size}px`);
    if (t.left < -1 || t.right > m.vw + 1)
      fail(name, `text leaves the screen: "${t.text}"`);
  }
  for (const c of m.controls) {
    if (c.left < -1 || c.right > m.vw + 1)
      fail(name, `control leaves the screen: "${c.name}"`);
    if (touch && !c.inline && c.h < 43.5 && c.w < 43.5)
      fail(
        name,
        `control under 44px: "${c.name}" ${Math.round(c.w)}x${Math.round(c.h)}`,
      );
    if (touch && !c.inline && c.h < 43.5)
      fail(name, `control lower than 44px: "${c.name}" ${Math.round(c.h)}`);
  }

  // The body and the lit muscle on the screen: the camera frame as drawn, times their share of it.
  const body = (m.cam.h * m.restShare) / m.free;
  const muscle = (m.cam.h * m.litShare) / m.free;
  if (moment.endsWith("1-arrive") && body < 0.85)
    fail(
      name,
      `at rest the model is ${Math.round(body * 100)}% of the free height`,
    );
  if (/(2-explore|3-question)$/.test(moment) && m.litShare) {
    if (muscle < 0.35 || muscle > 0.45)
      fail(
        name,
        `the lit muscle is ${Math.round(muscle * 100)}% of the free height`,
      );
    shares.push(muscle);
  }
  if (touch)
    for (const t of m.texts)
      if (t.key) fail(name, `a key hint is shown with touch: "${t.text}"`);
  if (m.placeholder.need > m.placeholder.room)
    fail(
      name,
      `the placeholder "${m.placeholder.text}" needs ${Math.round(m.placeholder.need)}px and has ${Math.round(m.placeholder.room)}`,
    );
  if (m.vw >= 960) {
    // a name card may lie over the body, but never over words or controls
    const hits = (c, o) =>
      c.left < o.right - 1 &&
      c.right > o.left + 1 &&
      c.top < o.bottom - 1 &&
      c.bottom > o.top + 1;
    for (const c of m.cards) {
      if (c.left < 0 || c.right > m.vw)
        fail(name, "a name card leaves the screen");
      for (const t of m.texts)
        if ((t.inMain || t.inViews) && hits(c, t))
          fail(name, `a name card lies over "${t.text}"`);
      for (const o of m.controls)
        if (o.inViews && hits(c, { ...o, top: o.top, bottom: o.bottom }))
          fail(name, `a name card lies over the control "${o.name}"`);
    }
    for (let i = 0; i < m.cards.length; i++)
      for (let j = i + 1; j < m.cards.length; j++)
        if (hits(m.cards[i], m.cards[j]))
          fail(name, "two name cards lie over each other");
    if (/(1-arrive|2-explore|3-question)$/.test(moment) && m.mainBottom > m.vh)
      fail(
        name,
        `the main button ends at ${Math.round(m.mainBottom)}, below the first screen`,
      );
  }

  // Contrast against what is really behind the text: paint the text away and read the pixels.
  await page
    .addStyleTag({
      content:
        "*{transition:none!important;color:transparent!important;caret-color:transparent!important;text-decoration-color:transparent!important} svg,kbd,.pin-line,.oi,.pin-dot,.pin-ring,.pin-q{visibility:hidden!important} *::placeholder{color:transparent!important}",
    })
    .then(async (tag) => {
      const shot = await page.screenshot({ fullPage: true });
      const { data, info } = await sharp(shot)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const k = info.width / m.vw;
      for (const t of m.texts) {
        if (t.colour[3] === 0) continue;
        const x0 = Math.max(0, Math.floor(t.x * k));
        const x1 = Math.min(info.width, Math.ceil((t.x + t.w) * k));
        const y0 = Math.max(0, Math.floor(t.y * k));
        const y1 = Math.min(info.height, Math.ceil((t.y + t.h) * k));
        const fg = lum(t.colour);
        let worst = 99;
        for (let y = y0; y < y1; y += 2)
          for (let x = x0; x < x1; x += 2) {
            const i = (y * info.width + x) * 3;
            worst = Math.min(
              worst,
              ratio(fg, lum([data[i], data[i + 1], data[i + 2]])),
            );
          }
        // large text may have 3:1 by the standard, but here it would mean that a title lies over
        // the model, so every text must reach 4.5:1
        if (worst < 4.5)
          fail(name, `contrast ${worst.toFixed(2)}:1 for "${t.text}"`);
        if (worst < lowest.text)
          Object.assign(lowest, { text: worst, where: `${name} "${t.text}"` });
      }
      await tag.evaluate((el) => el.remove());
    });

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
}

async function pictures(browser) {
  if (!filter) {
    await rm(out, { recursive: true, force: true });
  }
  await mkdir(out, { recursive: true });
  for (const [moment, query] of Object.entries({
    ...MOMENTS,
    ...ARM,
    ...EXTRA,
  })) {
    const extra = moment in EXTRA;
    for (const lang of extra ? ["ru"] : ["ru", "en"]) {
      for (const size of Object.keys(SIZES)) {
        const pictured =
          PICTURED.includes(size) &&
          !((extra || moment in ARM) && size === "wide");
        const file = `${moment}--${lang}--${size}.jpg`;
        if (filter && !file.includes(filter)) continue;
        if (extra && !pictured) continue;
        const { context, page } = await open(browser, size, query, lang);
        await check(page, file, size, moment);
        if (size === "zoomed") {
          const seen = await page.evaluate(() => {
            const s = document.querySelector(".stage").getBoundingClientRect();
            const c = document.querySelector(".cam-a").getBoundingClientRect();
            return {
              stage: Math.min(s.bottom, innerHeight) - Math.max(s.top, 0),
              body: Math.min(c.bottom, innerHeight) - Math.max(c.top, 0),
            };
          });
          if (seen.stage < 250 || seen.body < 220)
            fail(
              file,
              `at 200% only ${Math.round(seen.body)}px of the body is visible`,
            );
        }
        if (pictured && KEPT.some((k) => k.test(file)))
          await keep(await page.screenshot(), join(out, file));
        await context.close();
      }
    }
  }
}

// One learner's way through the four moments, with keys only.
async function keyboard(browser) {
  const { context, page } = await open(browser, "desktop", "", "ru");
  const at = () => page.evaluate(() => document.documentElement.dataset.m);
  const view = () => page.evaluate(() => document.documentElement.dataset.view);
  const focus = () =>
    page.evaluate(
      () =>
        document.activeElement?.id ||
        document.activeElement?.innerText?.trim().slice(0, 24),
    );
  const expect = async (what, got, want) => {
    if ((await got) !== want)
      fail("keyboard", `${what}: expected ${want}, got ${await got}`);
  };

  await page.keyboard.press("Tab"); // skip link
  await expect("first Tab stop", focus(), "К содержанию");
  // every control can be reached and shows a focus ring
  const stops = [];
  for (let i = 0; i < 16; i++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(() => {
      const at = document.activeElement;
      const el = at.closest("label") ?? at;
      if (at === document.body) return { name: "", ring: true }; // past the last stop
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
    if (!s.ring) fail("keyboard", `no visible focus on "${s.name}"`);
  }
  for (const need of [
    "Начать занятие",
    "Открыть атлас",
    "Спереди",
    "Ярче",
    "Сообщить об ошибке",
  ])
    if (!stops.some((s) => s.startsWith(need)))
      fail("keyboard", `Tab does not reach "${need}" (${stops.join(" | ")})`);

  await page.keyboard.press("2");
  await expect("key 2", view(), "back");
  await page.keyboard.press("r");
  await expect("key R", view(), "front");
  await page.keyboard.press("Shift+ArrowRight");
  await expect("Shift and the right arrow turn the model", view(), "left");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect("Shift and the left arrow turn it back", view(), "front");
  await page.keyboard.press("/");
  await expect("key /", focus(), "q");
  await page.keyboard.type("плеч");
  if ((await page.locator("#q-list [data-id]").count()) !== 2)
    fail("keyboard", "search for «плеч» should find two muscles");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect("search, Enter", at(), "explore");
  await page.keyboard.press("3");
  await expect("key 3 in the atlas", view(), "left");
  await page.keyboard.press("Escape");
  await expect("Esc clears the selection", at(), "arrive");
  await expect("Esc brings the front view back", view(), "front");
  await page.locator('[data-panel="arrive"] [data-go="explore"]').focus();
  await page.keyboard.press("Enter");
  await expect("Open the atlas", at(), "explore");
  await page.keyboard.press("t");
  await expect("key T", at(), "question");
  await expect("the answer line has the focus", focus(), "answer");
  await page.keyboard.press("4");
  await expect("key 4 while answering", view(), "right");
  await page.keyboard.press("1");
  await page.keyboard.type("плечевая мышца");
  await page.keyboard.press("Enter");
  await expect("Enter answers", at(), "feedback");
  if (
    (await page.evaluate(() => document.documentElement.dataset.result)) !==
    "wrong"
  )
    fail("keyboard", "the wrong answer is not marked wrong");
  await page.keyboard.press("Enter");
  await expect("Enter goes on", at(), "question");
  await page.keyboard.type("Biceps brachii");
  await page.keyboard.press("Enter");
  if (
    (await page.evaluate(() => document.documentElement.dataset.result)) !==
    "right"
  )
    fail("keyboard", "the right answer is not accepted");
  await context.close();
}

// The move of the camera: it runs, it can be turned back half way, and it is off on request.
async function motion(browser) {
  const still = await open(browser, "desktop", "", "ru", true);
  const d = await still.page.evaluate(
    () => getComputedStyle(document.querySelector(".cam-a")).transitionDuration,
  );
  if (d.split(",").some((x) => Number.parseFloat(x) > 0.001))
    fail("motion", `reduced motion still animates (${d})`);
  await still.context.close();

  const { context, page } = await open(browser, "desktop", "", "ru", false);
  const top = () =>
    page.evaluate(
      () => document.querySelector(".cam-a").getBoundingClientRect().height,
    );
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

  if (!filter) {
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

const browser = await chromium.launch();
await pictures(browser);
if (!filter) {
  await keyboard(browser);
  await motion(browser);
}
await browser.close();
server.close();

console.log(
  `${(await readdir(out)).length} pictures in docs/design/stage/screenshots`,
);
console.log(
  `lowest text contrast measured: ${lowest.text.toFixed(2)}:1 at ${lowest.where}`,
);
if (shares.length)
  console.log(
    `the lit muscle fills ${Math.round(Math.min(...shares) * 100)} to ${Math.round(Math.max(...shares) * 100)}% of the free height`,
  );
if (problems.length) {
  console.error(
    `\n${problems.length} problems:\n${[...new Set(problems)].join("\n")}`,
  );
  process.exit(1);
}
console.log("no problems found");
