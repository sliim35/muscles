// Draws the logo "m." and its icons, the two directions that were not chosen, and chosen.png.
// Run from the repository root: node docs/design/logo/build.mjs
// Every shape is built here from a few numbers. Nothing is traced. Change the numbers, not the files.
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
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

const r2 = (n) => Math.round(n * 100) / 100;
const circle = (c, r) =>
  `M${r2(c[0] - r)} ${r2(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const square = (x, y, w, r) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${w - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

// ---------- the mark: "m." ----------
// Anatomists write "m." before the Latin name of a muscle. Three stems, two round arches, and a
// full stop that is lit, as one muscle is lit on the stage.

// The full drawing, 61 wide and 30 high. The stems stand from 0.5 to 29.5, which is the height
// of a capital of the name beside it. Round parts reach half a unit further, as in type.
const FULL = {
  stroke: 7.6, // a stem
  pitch: 21, // from one stem to the next
  height: 29,
  over: 0.5, // how far the arches rise above the stems, and the full stop sinks under the line
  thin: 0.5, // an arch is this much thinner at its top than a stem, so that it looks equal
  gap: 3, // from the last stem to the full stop
  dot: 4.2, // radius of the full stop: a little wider than a stem
};
FULL.width = 2 * FULL.pitch + FULL.stroke + FULL.gap + 2 * FULL.dot;
FULL.box = [FULL.width, FULL.height + 2 * FULL.over];
FULL.baseline = FULL.over + FULL.height;

function markFull() {
  const { stroke: s, pitch, over, thin, gap, dot } = FULL;
  const base = FULL.baseline;
  // an arch is half a ring, from the left edge of one stem to the right edge of the next
  const outer = pitch / 2 + s / 2;
  const inner = pitch / 2 - s / 2;
  const cy = outer; // so the top of an arch is at 0
  const stem = (x, y) => `M${r2(x)} ${r2(y)}h${s}V${base}h${-s}Z`;
  const arch = (x) =>
    `M${r2(x)} ${cy}A${outer} ${outer} 0 0 1 ${r2(x + pitch + s)} ${cy}h${-s}A${inner} ${r2(inner + thin)} 0 0 0 ${r2(x + s)} ${cy}Z`;
  const m =
    stem(0, over) +
    stem(pitch, cy) +
    stem(2 * pitch, cy) +
    arch(0) +
    arch(pitch);
  const stop = circle([2 * pitch + s + gap + dot, base + over - dot], dot);
  return [{ d: m }, { d: stop, lit: true }];
}

// The small drawing, on the pixel grid of a 16 px icon. Every edge lies on a whole pixel: stems
// and arches are 2 px, the openings are 2 px, and the full stop is 3 px and stands 2 px apart.
// The m is drawn narrower and taller than in the full drawing: at this size a wide, low m closes
// up. The full stop is a square with soft corners, because a 3 px circle turns into a cross.
function markPixel({ x = 1, y = 3, height = 9, gap = 2 } = {}) {
  const s = 2;
  const open = 2;
  const pitch = s + open;
  const outer = (2 * s + open) / 2;
  const base = y + height;
  const cy = y + outer;
  const stem = (at, from) => `M${at} ${from}h${s}V${base}h${-s}Z`;
  const arch = (at) =>
    `M${at} ${cy}A${outer} ${outer} 0 0 1 ${at + pitch + s} ${cy}h${-s}A${open / 2} ${open / 2} 0 0 0 ${at + s} ${cy}Z`;
  const m =
    stem(x, y) +
    stem(x + pitch, cy) +
    stem(x + 2 * pitch, cy) +
    arch(x) +
    arch(x + pitch);
  const stop = square(x + 2 * pitch + s + gap, base - 3, 3, 0.75);
  return [{ d: m }, { d: stop, lit: true }];
}

// ---------- the two directions that were not chosen ----------

const pt = (p) => `${r2(p[0])} ${r2(p[1])}`;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// A muscle belly between two ends. w: half width at the widest place; at: where that place is;
// tipA, tipB: half width of each end; tendon: how long each end stays thin; full: how long the
// belly stays wide; left, right: the bulge of each side.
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
    tipA = 0,
    tipB = 0,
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

// A: the letter М of four muscle bellies, one of them lit. In a 64 x 64 box.
function markLetter() {
  const k = {
    x: 10.5,
    top: 7,
    foot: 57,
    valley: 46.5,
    stem: 5.7,
    slant: 6,
    tip: 1.8,
    sole: 2.7,
    at: 0.43,
    tendon: 0.52,
    full: 0.3,
  };
  const o = { at: k.at, tendon: k.tendon, full: k.full };
  const valley = [32, k.valley];
  const reach = len(sub(valley, [k.x, k.top])) / (k.valley - k.top);
  const from = k.x - k.tip + k.tip * reach;
  const stem = (x) =>
    belly([x, k.top], [x, k.foot], k.stem, { ...o, tipA: k.tip, tipB: k.sole });
  const slant = (x) =>
    belly([x, k.top], valley, k.slant, { ...o, tipA: k.tip, levelA: true });
  return [
    { d: stem(k.x) },
    { d: slant(64 - from) },
    { d: stem(64 - k.x) },
    { d: slant(from), lit: true },
  ];
}

// C: a muscle belly lying down with its tendon, which is also a mouse. In a 64 x 64 box.
function markMouse() {
  const body = belly([3, 50], [46, 46], 13, {
    at: 0.6,
    left: 0.4,
    right: 1.25,
    tendon: 0.22,
    full: 0.6,
  });
  const tail =
    "M46 46C51 46.4 55 39 54 28C53.4 20 57 14 62 11C60 16 58.6 21 59 28C60 41 52 49.5 40 48.6Z";
  return [{ d: body + tail + circle([21, 30], 5.4) }];
}

// What the header had before: a ring, a line and a dot. Only for the picture.
function markBefore() {
  const k = 64 / 28;
  return [
    { d: circle([6.5 * k, 6.5 * k], 4 * k), stroke: 1.5 * k },
    { d: `M${9.6 * k} ${9.6 * k}L${18.4 * k} ${18.4 * k}`, stroke: 1.5 * k },
    { d: circle([21.5 * k, 21.5 * k], 4.5 * k), lit: true },
  ];
}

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
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(w)} ${r2(h)}" width="${r2(w)}" height="${r2(h)}" role="img"><title>${title}</title>${body}</svg>\n`;

const words = JSON.parse(await readFile(join(here, "wordmark.json"), "utf8"));
const NAMES = { ru: "Мышцы", en: "Muscles" };

// The name beside "m.": the same baseline, capitals as high as the stems, and three quarters of
// that height between the full stop and the name. That is about twice a word space, so the two
// do not read as one line of text.
const LOCKUP = { gap: 0.75 * FULL.height, pad: 6 };
function lockup(scheme, lang) {
  const word = words[lang];
  const k = FULL.height / word.cap;
  const x = FULL.width + LOCKUP.gap;
  const y = LOCKUP.pad + FULL.baseline;
  const name = `<path d="${word.d}" fill="${scheme.fg}" transform="translate(${r2(x)} ${r2(y)}) scale(${Math.round(k * 1e5) / 1e5})"/>`;
  return wrap(
    x + word.width * k,
    FULL.box[1] + 2 * LOCKUP.pad,
    paths(markFull(), scheme, `translate(0 ${LOCKUP.pad})`) + name,
    NAMES[lang],
  );
}

// A direction that was not chosen: the mark in a 64 box, the name 16 units away, capitals 26 high.
function lockupOld(parts, scheme, lang) {
  const word = words[lang];
  const k = 26 / word.cap;
  const name = `<path d="${word.d}" fill="${scheme.fg}" transform="translate(80 45) scale(${Math.round(k * 1e5) / 1e5})"/>`;
  return wrap(
    80 + word.width * k + 2,
    64,
    paths(parts, scheme) + name,
    NAMES[lang],
  );
}

async function save(path, text) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

for (const [folder, draw] of [
  ["a-letter-of-bellies", markLetter],
  ["c-belly-and-mouse", markMouse],
]) {
  const parts = draw();
  for (const [name, scheme] of Object.entries(SCHEMES)) {
    await save(
      join(here, "directions", folder, `mark--${name}.svg`),
      wrap(64, 64, paths(parts, scheme), "Muscles"),
    );
    for (const lang of ["ru", "en"])
      await save(
        join(here, "directions", folder, `${lang}--${name}.svg`),
        lockupOld(parts, scheme, lang),
      );
  }
}

// ---------- the files of the mark ----------

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 72 * Math.max(4, (size / 16) * 4) })
    .resize(size, size)
    .png()
    .toBuffer();

// Where the eye puts the middle of "m.": half way between the middle of its box and its centre
// of weight. The full stop is light, so the weight lies to the left of the middle of the box.
async function opticalCentre() {
  const k = 10;
  const [w, h] = [Math.round(FULL.box[0] * k), Math.round(FULL.box[1] * k)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FULL.box[0]} ${FULL.box[1]}" width="${w}" height="${h}">${paths(markFull(), { fg: "#fff", lit: "#fff" })}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg))
    .resize(w, h)
    .ensureAlpha()
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  let sx = 0;
  let sy = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const a = data[y * info.width + x];
      sum += a;
      sx += a * (x + 0.5);
      sy += a * (y + 0.5);
    }
  const weight = [sx / sum / k, sy / sum / k];
  return {
    weight,
    centre: [
      (weight[0] + FULL.box[0] / 2) / 2,
      (weight[1] + FULL.box[1] / 2) / 2,
    ],
  };
}
const optical = await opticalCentre();

// A square icon: the full drawing on the stage colour, its optical centre in the middle.
// share: width of the mark as a share of the icon. radius: of the corners, as a share.
function tile({ share, radius = 0 }) {
  const k = (64 * share) / FULL.box[0];
  const shift = `translate(${r2(32 - optical.centre[0] * k)} ${r2(32 - optical.centre[1] * k)}) scale(${r2(k * 1000) / 1000})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${r2(64 * radius)}" fill="${STAGE}"/>${paths(markFull(), SCHEMES.dark, shift)}</svg>`;
}
// The small icon with no ground. It follows the colour scheme of the browser.
const adaptive = (parts) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><title>Muscles</title><style>path{fill:${INK}}.lit{fill:${RED_ON_LIGHT}}@media (prefers-color-scheme:dark){path{fill:${BONE}}.lit{fill:${RED}}}</style>${parts
    .map((p) => `<path${p.lit ? ' class="lit"' : ""} d="${p.d}"/>`)
    .join("")}</svg>\n`;
// The small icon on a ground of its own, for files that cannot follow the scheme. The m keeps one
// pixel from the edge, so the full stop stands one pixel from the m, in its own colour.
const pixelTile = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="${STAGE}"/>${paths(markPixel({ x: 1, y: 4, height: 8, gap: 1 }), SCHEMES.dark)}</svg>`;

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

const [W, H] = FULL.box;
await save(
  join(here, "logo.svg"),
  wrap(W, H, paths(markFull(), SCHEMES.dark), "Muscles"),
);
await save(
  join(here, "logo--light.svg"),
  wrap(W, H, paths(markFull(), SCHEMES.light), "Muscles"),
);
await save(
  join(here, "logo--one-colour.svg"),
  wrap(
    W,
    H,
    paths(markFull(), { fg: "currentColor", lit: "currentColor" }),
    "Muscles",
  ),
);
for (const lang of ["ru", "en"]) {
  await save(join(here, `logo-${lang}.svg`), lockup(SCHEMES.dark, lang));
  await save(
    join(here, `logo-${lang}--light.svg`),
    lockup(SCHEMES.light, lang),
  );
}
await save(join(here, "favicon.svg"), adaptive(markPixel()));
const sizes = [];
for (const size of [16, 32, 48])
  sizes.push({ size, data: await png(pixelTile(), size) });
await writeFile(join(here, "favicon.ico"), ico(sizes));
// iOS cuts the corners itself, so its icon has none.
await writeFile(
  join(here, "apple-touch-icon.png"),
  await png(tile({ share: 0.62 }), 180),
);
await writeFile(
  join(here, "icon-192.png"),
  await png(tile({ share: 0.62, radius: 0.22 }), 192),
);
await writeFile(
  join(here, "icon-512.png"),
  await png(tile({ share: 0.62, radius: 0.22 }), 512),
);
// A maskable icon may be cut to a circle: the mark stays inside the middle 60%.
await writeFile(
  join(here, "icon-maskable-512.png"),
  await png(tile({ share: 0.5 }), 512),
);

// ---------- the picture: before and after ----------

const b64 = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;
const fonts = pathToFileURL(join(here, "..", "stage", "fonts")).href;
const pixelPng = async (scheme, size) =>
  b64(
    await png(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">${paths(markPixel(), scheme)}</svg>`,
      size,
    ),
  );
const beforePng = async (scheme, size) =>
  b64(
    await png(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${paths(markBefore(), scheme)}</svg>`,
      size,
    ),
  );

const header = (mark, name, nav) =>
  `<div class="head"><span class="brand">${mark}<span>${name}</span></span><span class="nav">${nav.map((n, i) => `<span${i ? "" : ' class="on"'}>${n}</span>`).join("")}</span><span class="search"><svg viewBox="0 0 20 20" width="20" height="20"><circle cx="9" cy="9" r="5.6"/><path d="m13.2 13.2 3.6 3.6"/></svg></span></div>`;
const tab = (cls, icon, name) =>
  `<div class="bar ${cls}"><div class="tab">${icon}<span>${name}</span><i>×</i></div><div class="tab off"><span>Wikipedia</span></div></div>`;
const img = (src, size, shown = size, cls = "") =>
  `<img${cls ? ` class="${cls}"` : ""} src="${src}" width="${shown}" height="${shown}" alt="">`;
const blank = `<svg class="blank" viewBox="0 0 16 16" width="16" height="16"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c-2.6 2.6-2.6 9.8 0 12.4M8 1.8c2.6 2.6 2.6 9.8 0 12.4"/></svg>`;
const NAV = {
  ru: ["Сегодня", "Атлас", "Прогресс"],
  en: ["Today", "Atlas", "Progress"],
};

const oldMark = `<svg class="old" viewBox="0 0 64 64" width="28" height="28">${paths(markBefore(), SCHEMES.dark)}</svg>`;
const newMark = (cls) =>
  `<svg${cls ? ` class="${cls}"` : ""} viewBox="0 0 ${W} ${H}">${paths(markFull(), SCHEMES.dark)}</svg>`;
const l16 = await pixelPng(SCHEMES.light, 16);
const d16 = await pixelPng(SCHEMES.dark, 16);
const l32 = await pixelPng(SCHEMES.light, 32);
const d32 = await pixelPng(SCHEMES.dark, 32);
const apple = b64(await png(tile({ share: 0.62 }), 180));
const round = b64(await png(tile({ share: 0.5 }), 180));
const ico16 = b64(await png(pixelTile(), 16));
const ico32 = b64(await png(pixelTile(), 32));

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{font-family:Onest;font-weight:100 900;src:url("${fonts}/onest-wght-cyrillic.woff2") format("woff2");unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:Onest;font-weight:100 900;src:url("${fonts}/onest-wght-latin.woff2") format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
*{box-sizing:border-box}body{margin:0;width:1600px;background:${STAGE};color:${BONE};font:16px/1.45 Onest,sans-serif;-webkit-font-smoothing:antialiased}
h1{margin:0;padding:34px 44px 22px;font-size:34px;font-weight:300;letter-spacing:-.03em}
main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
section{padding:8px 44px 40px;border-top:1px solid rgb(241 235 225/.14)}section+section{border-left:1px solid rgb(241 235 225/.14);background:#14110f}
h2{margin:18px 0 2px;font-size:22px;font-weight:500;letter-spacing:-.02em}h3{margin:26px 0 10px;color:#a0978d;font-size:14px;font-weight:500}p{margin:0;color:#beb5a9;font-size:15px}
.head{display:flex;align-items:center;gap:26px;height:62px}.head+.head{border-top:1px solid rgb(241 235 225/.08)}
.brand{display:inline-flex;align-items:center;gap:10px;font-size:19px;font-weight:500;letter-spacing:-.02em}
.brand:has(.new){align-items:baseline;gap:.53em}.new{flex:none;height:${r2((H / FULL.height) * 0.707)}em;width:auto;margin-bottom:${r2((-FULL.over / FULL.height) * 0.707)}em}
.nav{display:flex;gap:22px;color:#beb5a9;font-weight:500}.nav .on{color:${BONE};text-decoration:underline;text-underline-offset:.5em}
.search{display:flex;align-items:center;width:150px;height:46px;margin-left:auto;padding:0 16px;border:1px solid rgb(241 235 225/.14);border-right:0;border-radius:999px 0 0 999px;background:rgb(241 235 225/.05)}.search svg,.blank{fill:none;stroke:#beb5a9;stroke-width:1.5;stroke-linecap:round}
.big{display:flex;align-items:center;gap:40px;height:150px}.big svg{height:96px;width:auto}.big .on-light{height:48px;padding:22px 26px;border-radius:12px;background:#f1ebe1;box-sizing:content-box}
.tabs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}.bar{overflow:hidden;display:flex;align-items:end;height:42px;padding:8px 8px 0;border-radius:10px 10px 0 0;font:13px system-ui,sans-serif}.bar.light{background:#dee1e6;color:#3c4043}.bar.dark{background:#202124;color:#e8eaed}
.tab{flex:none;display:flex;align-items:center;gap:8px;width:200px;height:34px;padding:0 10px;border-radius:9px 9px 0 0}.bar.light .tab{background:#fff}.bar.dark .tab{background:#35363a}.tab.off{background:none!important;opacity:.7;padding-left:34px}.tab i{margin-left:auto;font-style:normal;opacity:.6}.bar.light .blank{stroke:#5f6368}.blank{stroke-width:1.2}
.px{display:flex;gap:12px;margin-top:12px}figure{display:flex;align-items:center;justify-content:center;gap:14px;margin:0;height:148px;padding:0 10px;border-radius:10px}figure.l{background:#fff}figure.d{background:#35363a}figure.true{padding:0 18px}.zoom img,.tab img{image-rendering:pixelated}
.note{margin-top:10px}.icons{display:flex;align-items:end;gap:28px}.icons img{display:block}.ios{border-radius:22.5%}.cut{border-radius:50%}.ios,.cut{outline:1px solid rgb(241 235 225/.14)}.icons figcaption,.none{color:#a0978d;font-size:14px}.icons div{display:grid;gap:8px}.pair{display:flex;gap:10px;align-items:end}
.none{display:grid;place-items:center;width:120px;height:120px;border:1px dashed rgb(241 235 225/.36);border-radius:22.5%}
</style><h1>The logo: before and after</h1><main>
<section><h2>Before</h2><p>A ring, a line and a dot. No icon for the tab or the home screen.</p>
<h3>The mark</h3><div class="big"><svg viewBox="0 0 64 64">${paths(markBefore(), SCHEMES.dark)}</svg></div>
<h3>In the header</h3>${header(oldMark, NAMES.ru, NAV.ru)}${header(oldMark, NAMES.en, NAV.en)}
<h3>In a browser tab</h3><div class="tabs">${tab("light", blank, NAMES.ru)}${tab("dark", blank, NAMES.en)}</div>
<div class="px"><figure class="l zoom">${img(await beforePng(SCHEMES.light, 16), 16, 128)}</figure><figure class="d zoom">${img(await beforePng(SCHEMES.dark, 16), 16, 128)}</figure></div>
<p class="note">The old mark as it would look at 16 px, eight times larger.</p>
<h3>App icon</h3><div class="icons"><div class="none">none</div></div></section>
<section><h2>After: “m.”</h2><p>As anatomists write it before the Latin name of a muscle. The full stop is lit.</p>
<h3>The mark</h3><div class="big">${newMark("")}<svg class="on-light" viewBox="0 0 ${W} ${H}">${paths(markFull(), SCHEMES.light)}</svg></div>
<h3>In the header</h3>${header(newMark("new"), NAMES.ru, NAV.ru)}${header(newMark("new"), NAMES.en, NAV.en)}
<h3>In a browser tab: true size, twice the size, and the 16 px icon eight times larger</h3><div class="tabs">${tab("light", img(l16, 16), NAMES.ru)}${tab("dark", img(d16, 16), NAMES.en)}</div>
<div class="px"><figure class="l true">${img(l16, 16)}${img(l32, 32)}</figure><figure class="d true">${img(d16, 16)}${img(d32, 32)}</figure><figure class="l zoom">${img(l16, 16, 128)}</figure><figure class="d zoom">${img(d16, 16, 128)}</figure></div>
<h3>App icon</h3><div class="icons"><div>${img(apple, 180, 120, "ios")}<figcaption>Home screen</figcaption></div><div>${img(round, 180, 120, "cut")}<figcaption>Cut to a circle</figcaption></div><div><span class="pair">${img(ico32, 32)}${img(ico16, 16)}</span><figcaption>favicon.ico, 32 and 16</figcaption></div></div></section>
</main></html>`;

const browser = await chromium.launch();
const page = await (
  await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
  })
).newPage();
const file = join(here, ".chosen.html");
await writeFile(file, html);
await page.goto(pathToFileURL(file).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(here, "chosen.png"), fullPage: true });
await browser.close();
await unlink(file);
console.log(
  `docs/design/logo: the mark is ${W} x ${H}; its optical centre is at ${optical.centre.map(r2).join(", ")}, its weight at ${optical.weight.map(r2).join(", ")}`,
);
