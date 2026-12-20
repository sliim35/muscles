// Draws the logo: three directions, the finished files of the recommended one, and comparison.png.
// Run from the repository root: node docs/design/logo/build.mjs
// Every mark is built here from a few numbers in a 64 x 64 box. Nothing is traced.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
// sharp comes with Astro and is not a dependency of its own.
const sharp = createRequire(require.resolve("astro/package.json"))("sharp");
const here = dirname(fileURLToPath(import.meta.url));

const BONE = "#f1ebe1";
const INK = "#15110f";
const STAGE = "#0e0c0b";
const RED = "#f0603f"; // on dark
const RED_ON_LIGHT = "#d2401f"; // the same red, darker: 3.9:1 on bone, 4.7:1 on white
const RECOMMENDED = "a";

// ---------- construction ----------

const r2 = (n) => Math.round(n * 100) / 100;
const pt = (p) => `${r2(p[0])} ${r2(p[1])}`;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// A muscle belly between two ends. w: half width at the widest place; at: where that place is;
// tipA, tipB: half width of each end (a tendon cut square, or level with the page when levelA
// is set); tendon: how long each end stays thin; full: how long the belly stays wide;
// left, right: the bulge of each side.
function belly(
  a,
  b,
  w,
  {
    at = 0.5,
    tendon = 0.34,
    full = 0.5,
    left = 1,
    right = 1,
    tip = 0,
    tipA = tip,
    tipB = tip,
    levelA = false,
  } = {},
) {
  const L = len(sub(b, a));
  const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const n = [-u[1], u[0]];
  const m = lerp(a, b, at);
  const la = L * at;
  const lb = L * (1 - at);
  const side = (s, k) => {
    const top = add(m, n, s * w * k);
    const a0 = levelA
      ? [a[0] + (Math.sign(n[0] * s) * tipA) / Math.abs(u[1]), a[1]]
      : add(a, n, s * tipA);
    const b0 = add(b, n, s * tipB);
    return {
      top,
      a0,
      b0,
      a1: add(a0, u, la * tendon),
      a2: add(top, u, -la * full),
      b1: add(top, u, lb * full),
      b2: add(b0, u, -lb * tendon),
    };
  };
  const A = side(1, left);
  const B = side(-1, right);
  return `M${pt(A.a0)}C${pt(A.a1)} ${pt(A.a2)} ${pt(A.top)}C${pt(A.b1)} ${pt(A.b2)} ${pt(A.b0)}L${pt(B.b0)}C${pt(B.b2)} ${pt(B.b1)} ${pt(B.top)}C${pt(B.a2)} ${pt(B.a1)} ${pt(B.a0)}Z`;
}
const circle = (c, r) =>
  `M${r2(c[0] - r)} ${r2(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// A: the letter М, which is the same in both alphabets, made of four bellies. Each belly is
// thickest near its origin at the top and runs out into a tendon, as the muscles of a limb do.
// One of them is lit, as one muscle is lit on the stage.
function markA({ small = false } = {}) {
  const k = small
    ? {
        x: 9.5,
        top: 6,
        foot: 58,
        valley: 47,
        stem: 5.6,
        slant: 6,
        tip: 3.1,
        sole: 3.1,
        point: 2.4,
        at: 0.47,
        tendon: 0.5,
        full: 0.3,
      }
    : {
        x: 10.5,
        top: 7,
        foot: 57,
        valley: 46.5,
        stem: 5.7,
        slant: 6,
        tip: 1.8,
        sole: 2.7,
        point: 0,
        at: 0.43,
        tendon: 0.52,
        full: 0.3,
      };
  const o = { at: k.at, tendon: k.tendon, full: k.full };
  const valley = [32, k.valley];
  // A slanted belly starts level with the top of its stem and shares the outer corner with it.
  const reach = len(sub(valley, [k.x, k.top])) / (k.valley - k.top);
  const from = k.x - k.tip + k.tip * reach;
  const stem = (x) =>
    belly([x, k.top], [x, k.foot], k.stem, { ...o, tipA: k.tip, tipB: k.sole });
  const slant = (x) =>
    belly([x, k.top], valley, k.slant, {
      ...o,
      tipA: k.tip,
      tipB: k.point,
      levelA: true,
    });
  return [
    { d: stem(k.x) },
    { d: slant(64 - from) },
    { d: stem(64 - k.x) },
    { d: slant(from), lit: true },
  ];
}

// B: "m." as anatomists write it before the name of every muscle, in Latin, which belongs to
// neither of the two languages. Three stems, two round arches, and a full stop that is lit.
function markB({ small = false } = {}) {
  const s = small ? 9 : 7.6; // stroke
  const r = small ? 10.75 : 10.5; // radius of an arch, to the middle of the stroke
  const x0 = small ? 6.5 : 8.5;
  const base = small ? 53 : 54;
  const top = small ? 22 : 25;
  const cy = top + r + s / 2 + (small ? 0 : 0.2);
  const h = s / 2;
  const stem = (x, y) => `M${r2(x - h)} ${y}h${s}V${base}h${-s}Z`;
  const arch = (x) =>
    `M${r2(x - h)} ${r2(cy)}a${r2(r + h)} ${r2(r + h)} 0 0 1 ${r2(2 * r + s)} 0h${-s}a${r2(r - h)} ${r2(r - h)} 0 0 0 ${r2(-(2 * r - s))} 0Z`;
  const dot = small ? { c: [58.2, 48.5], r: 4.6 } : { c: [59.2, 50.2], r: 4.2 };
  return [
    {
      d:
        stem(x0, top) +
        stem(x0 + 2 * r, cy) +
        stem(x0 + 4 * r, cy) +
        arch(x0) +
        arch(x0 + 2 * r),
    },
    { d: circle(dot.c, dot.r), lit: true },
  ];
}

// C: a muscle belly lying down, and its tendon. Seen again it is a mouse: Latin "musculus"
// is literally "little mouse" (the source is in README.md).
function markC({ small = false } = {}) {
  const body = belly([3, 50], [46, 46], 13, {
    at: 0.6,
    left: 0.4,
    right: 1.25,
    tendon: 0.22,
    full: 0.6,
  });
  const tail = small
    ? "M46 46.5C51 47 54.6 40 53.4 28C52.6 19 56 13 61.5 9C60.2 16 60 21 60.6 28C62 42.5 53 51 40 49.6Z"
    : "M46 46C51 46.4 55 39 54 28C53.4 20 57 14 62 11C60 16 58.6 21 59 28C60 41 52 49.5 40 48.6Z";
  return [
    { d: body + tail + circle([21, small ? 29.5 : 30], small ? 6 : 5.4) },
  ];
}

// What the header has today: a ring, a line and a dot.
function markNow() {
  const k = 64 / 28;
  return [
    {
      d: `M${6.5 * k} ${6.5 * k}m${-4 * k} 0a${4 * k} ${4 * k} 0 1 0 ${8 * k} 0a${4 * k} ${4 * k} 0 1 0 ${-8 * k} 0Z`,
      stroke: 1.5 * k,
    },
    { d: `M${9.6 * k} ${9.6 * k}L${18.4 * k} ${18.4 * k}`, stroke: 1.5 * k },
    { d: circle([21.5 * k, 21.5 * k], 4.5 * k), lit: true },
  ];
}

const DIRECTIONS = {
  a: { folder: "a-letter-of-bellies", title: "A. The letter", draw: markA },
  b: {
    folder: "b-m-with-a-full-stop",
    title: "B. The abbreviation",
    draw: markB,
  },
  c: { folder: "c-belly-and-mouse", title: "C. The little mouse", draw: markC },
};

// ---------- SVG ----------

const SCHEMES = {
  dark: { fg: BONE, lit: RED },
  light: { fg: INK, lit: RED_ON_LIGHT },
  "one-colour-dark": { fg: BONE, lit: BONE },
  "one-colour-light": { fg: INK, lit: INK },
};

function paths(parts, { fg, lit }, shift = "") {
  const one = (p) => {
    const colour = p.lit ? lit : fg;
    return p.stroke
      ? `<path d="${p.d}" fill="none" stroke="${colour}" stroke-width="${r2(p.stroke)}"/>`
      : `<path d="${p.d}" fill="${colour}"/>`;
  };
  const body = parts.map(one).join("");
  return shift ? `<g transform="${shift}">${body}</g>` : body;
}
const wrap = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(w)} ${h}" width="${r2(w)}" height="${h}" role="img"><title>${title}</title>${body}</svg>\n`;

const words = JSON.parse(await readFile(join(here, "wordmark.json"), "utf8"));
const NAMES = { ru: "Мышцы", en: "Muscles" };
// The name stands beside the mark: its capitals are 26 of the mark's 64 units high, 16 units away.
function lockup(parts, scheme, lang) {
  const word = words[lang];
  const k = 26 / word.cap;
  const x = 64 + 16;
  const y = 32 + 13;
  const name = `<path d="${word.d}" fill="${scheme.fg}" transform="translate(${x} ${y}) scale(${r2(k * 1000) / 1000})"/>`;
  return wrap(
    x + word.width * k + 2,
    64,
    paths(parts, scheme) + name,
    NAMES[lang],
  );
}

async function save(path, text) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

for (const [, dir] of Object.entries(DIRECTIONS)) {
  const parts = dir.draw();
  for (const [name, scheme] of Object.entries(SCHEMES)) {
    await save(
      join(here, "directions", dir.folder, `mark--${name}.svg`),
      wrap(64, 64, paths(parts, scheme), "Muscles"),
    );
    for (const lang of ["ru", "en"])
      await save(
        join(here, "directions", dir.folder, `${lang}--${name}.svg`),
        lockup(parts, scheme, lang),
      );
  }
}

// ---------- the small drawing, and the icons ----------

// In a tab the mark is 16 pixels. The small drawing has thicker tendons and fills the box.
// With no background it follows the colour scheme of the browser.
const adaptive = (parts) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>Muscles</title><style>path{fill:${INK}}.lit{fill:${RED_ON_LIGHT}}@media (prefers-color-scheme:dark){path{fill:${BONE}}.lit{fill:${RED}}}</style>${parts
    .map((p) => `<path${p.lit ? ' class="lit"' : ""} d="${p.d}"/>`)
    .join("")}</svg>\n`;
// For places that cannot follow the scheme: the mark on a tile of the stage colour.
const tile = (parts, { size = 64, share = 0.72, radius = 0.22 } = {}) => {
  const k = share;
  const o = (64 * (1 - k)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" rx="${r2(64 * radius)}" fill="${STAGE}"/>${paths(parts, SCHEMES.dark, `translate(${r2(o)} ${r2(o)}) scale(${k})`)}</svg>`;
};
const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 72 * Math.max(1, size / 64) * 4 })
    .resize(size, size)
    .png()
    .toBuffer();
const plain = (parts, scheme, size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">${paths(parts, scheme)}</svg>`;

// An .ico file is a short list followed by PNG pictures.
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pictures.map((p) => p.data)]);
}

{
  const dir = DIRECTIONS[RECOMMENDED];
  const full = dir.draw();
  const small = dir.draw({ small: true });
  await save(
    join(here, "logo.svg"),
    wrap(64, 64, paths(full, SCHEMES.dark), "Muscles"),
  );
  await save(join(here, "logo-ru.svg"), lockup(full, SCHEMES.dark, "ru"));
  await save(join(here, "logo-en.svg"), lockup(full, SCHEMES.dark, "en"));
  await save(
    join(here, "logo-ru--light.svg"),
    lockup(full, SCHEMES.light, "ru"),
  );
  await save(
    join(here, "logo-en--light.svg"),
    lockup(full, SCHEMES.light, "en"),
  );
  await save(join(here, "favicon.svg"), adaptive(small));
  const sizes = [];
  for (const size of [16, 32, 48])
    sizes.push({
      size,
      data: await png(
        tile(size <= 16 ? small : full, {
          share: size <= 16 ? 0.84 : 0.76,
          radius: 0.2,
        }),
        size,
      ),
    });
  await writeFile(join(here, "favicon.ico"), ico(sizes));
  // iOS cuts the corners itself, so its tile has none.
  await writeFile(
    join(here, "apple-touch-icon.png"),
    await png(tile(full, { share: 0.66, radius: 0 }), 180),
  );
  await writeFile(
    join(here, "icon-192.png"),
    await png(tile(full, { share: 0.68 }), 192),
  );
  await writeFile(
    join(here, "icon-512.png"),
    await png(tile(full, { share: 0.68 }), 512),
  );
  // a maskable icon may be cut to a circle: the mark stays inside the middle 60%
  await writeFile(
    join(here, "icon-maskable-512.png"),
    await png(tile(full, { share: 0.5, radius: 0 }), 512),
  );
}

// ---------- the comparison for the owner ----------

const b64 = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;
const fonts = pathToFileURL(join(here, "..", "stage", "fonts")).href;

async function row(key, title, note, weak, draw) {
  const full = draw();
  const small = draw({ small: true });
  const icon = async (scheme, size) =>
    b64(await png(plain(size <= 16 ? small : full, scheme, size), size));
  const d16 = await icon(SCHEMES.dark, 16);
  const l16 = await icon(SCHEMES.light, 16);
  const d32 = await icon(SCHEMES.dark, 32);
  const l32 = await icon(SCHEMES.light, 32);
  const mark = (size, scheme = SCHEMES.dark) =>
    `<svg viewBox="0 0 64 64" width="${size}" height="${size}">${paths(full, scheme)}</svg>`;
  const header = (name, nav) =>
    `<div class="head"><span class="brand">${mark(26)}<span>${name}</span></span><span class="nav">${nav.map((n, i) => `<span${i ? "" : ' class="on"'}>${n}</span>`).join("")}</span><span class="search"><svg viewBox="0 0 20 20" width="20" height="20"><circle cx="9" cy="9" r="5.6"/><path d="m13.2 13.2 3.6 3.6"/></svg></span></div>`;
  const tab = (cls, src, name) =>
    `<div class="bar ${cls}"><div class="tab"><img src="${src}" width="16" height="16" alt=""><span>${name}</span><i>×</i></div><div class="tab off"><span>Wikipedia</span></div></div>`;
  return `<section class="${key === RECOMMENDED ? "pick" : ""}">
  <div class="what"><h2>${title}${key === RECOMMENDED ? " <em>recommended</em>" : ""}</h2><p>${note}</p>${weak ? `<p class="weak">Weak point: ${weak}</p>` : ""}</div>
  <div class="big">${mark(170)}</div>
  <div class="heads">${header("Мышцы", ["Сегодня", "Атлас", "Прогресс"])}${header("Muscles", ["Today", "Atlas", "Progress"])}
    <div class="one"><span class="on-dark">${mark(44, SCHEMES["one-colour-dark"])}</span><span class="on-light">${mark(44, SCHEMES["one-colour-light"])}</span><span class="on-light">${mark(44, SCHEMES.light)}</span></div></div>
  <div class="tabs">${tab("light", l16, "Мышцы")}${tab("dark", d16, "Muscles")}
    <div class="px"><figure class="on-light"><img src="${l32}" width="32" height="32" alt=""><img src="${l16}" width="16" height="16" alt=""></figure><figure class="on-dark"><img src="${d32}" width="32" height="32" alt=""><img src="${d16}" width="16" height="16" alt=""></figure>
    <figure class="on-light zoom"><img src="${l16}" width="128" height="128" alt=""></figure><figure class="on-dark zoom"><img src="${d16}" width="128" height="128" alt=""></figure></div></div>
</section>`;
}

const rows = [
  await row(
    "now",
    "Now",
    "A ring, a line and a dot. It says nothing about muscles, and it looks like a second search sign.",
    "",
    () => markNow(),
  ),
  await row(
    "a",
    "A. The letter",
    "М is the same letter in both alphabets. It is made of four muscle bellies that run out into tendons. One is lit, as on the stage.",
    "at 16 px the bellies flatten, and an М with one red stroke remains.",
    markA,
  ),
  await row(
    "b",
    "B. The abbreviation",
    "Anatomists write “m.” before the Latin name of a muscle. The full stop is lit.",
    "a small m with a dot is a common kind of logo.",
    markB,
  ),
  await row(
    "c",
    "C. The little mouse",
    "A muscle belly and its tendon. Latin “musculus” means “little mouse”.",
    "it is nearly a blob at 16 px, and a mouse can suggest pest control.",
    markC,
  ),
];

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{font-family:Onest;font-weight:100 900;src:url("${fonts}/onest-wght-cyrillic.woff2") format("woff2");unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:Onest;font-weight:100 900;src:url("${fonts}/onest-wght-latin.woff2") format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
*{box-sizing:border-box}body{margin:0;width:1600px;background:${STAGE};color:${BONE};font:16px/1.45 Onest,sans-serif;-webkit-font-smoothing:antialiased}
h1{margin:0;padding:34px 44px 6px;font-size:34px;font-weight:300;letter-spacing:-.03em}.sub{margin:0;padding:0 44px 22px;color:#beb5a9}
.cols{display:grid;grid-template-columns:230px 200px 500px 1fr;gap:0 28px;padding:0 44px 8px;color:#a0978d;font-size:14px;font-weight:500}
section{display:grid;grid-template-columns:230px 200px 500px 1fr;gap:0 28px;align-items:center;padding:26px 44px;border-top:1px solid rgb(241 235 225/.14)}
section.pick{background:#14110f}
h2{margin:0;font-size:22px;font-weight:500;letter-spacing:-.02em}.what p{margin:8px 0 0;color:#beb5a9;font-size:15px}.what .weak{color:#a0978d}h2 em{margin-left:6px;padding:2px 9px 3px;border:1px solid rgb(241 235 225/.36);border-radius:999px;font-size:13px;font-style:normal;font-weight:500;letter-spacing:0;vertical-align:3px}
.big{display:grid;place-items:center;height:190px}
.head{display:flex;align-items:center;gap:26px;height:62px;padding:0 4px}.head+.head{border-top:1px solid rgb(241 235 225/.08)}
.brand{display:inline-flex;align-items:center;gap:10px;font-size:19px;font-weight:500;letter-spacing:-.02em}.nav{display:flex;gap:22px;color:#beb5a9;font-weight:500}.nav .on{color:${BONE};text-decoration:underline;text-underline-offset:.5em}
.search{display:flex;align-items:center;width:150px;height:46px;margin-left:auto;padding:0 16px;border:1px solid rgb(241 235 225/.14);border-right:0;border-radius:999px 0 0 999px;background:rgb(241 235 225/.05)}.search svg{fill:none;stroke:#beb5a9;stroke-width:1.5;stroke-linecap:round}
.one{display:flex;gap:10px;margin-top:10px}.one span{display:grid;place-items:center;width:76px;height:64px;border-radius:10px}.on-dark{background:#1d1917}.on-light{background:#f1ebe1}
.tabs{display:grid;gap:10px}.bar{display:flex;align-items:end;height:42px;padding:8px 8px 0;border-radius:10px 10px 0 0;font:13px system-ui,sans-serif}.bar.light{background:#dee1e6;color:#3c4043}.bar.dark{background:#202124;color:#e8eaed}
.tab{display:flex;align-items:center;gap:8px;width:200px;height:34px;padding:0 10px;border-radius:9px 9px 0 0}.bar.light .tab{background:#fff}.bar.dark .tab{background:#35363a}.tab.off{background:none!important;opacity:.7;padding-left:34px}.tab i{margin-left:auto;font-style:normal;opacity:.6}.tab img{image-rendering:pixelated}
.px{display:flex;gap:10px;margin-top:4px}figure{display:flex;align-items:center;justify-content:center;gap:14px;margin:0;height:142px;min-width:84px;padding:0 12px;border-radius:10px}figure.on-light{background:#fff}figure.on-dark{background:#35363a}.zoom{padding:0 7px}.zoom img{image-rendering:pixelated}
</style><h1>Logo: three directions</h1><p class="sub">The owner chooses. Nothing is in the app yet.</p>
<div class="cols"><span></span><span>The mark</span><span>In the header, and in one colour</span><span>In a browser tab: true size, then the 16 px icon eight times larger</span></div>
${rows.join("")}</html>`;

const browser = await chromium.launch();
const page = await (
  await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
  })
).newPage();
const file = join(here, ".comparison.html");
await writeFile(file, html);
await page.goto(pathToFileURL(file).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(here, "comparison.png"), fullPage: true });
await browser.close();
await (await import("node:fs/promises")).rm(file);
console.log(
  "docs/design/logo: three directions, the finished files of the recommended one, and comparison.png",
);
