// Turns the studio renders into the pictures of the prototype, and writes img/pictures.js: where
// each picture sits in the frame of its camera and where the lit muscle is in it.
// Run from the repository root: node docs/design/stage/make-images.mjs <folder with renders>
// The renders are transparent PNG files made by render/stage.py from the Z-Anatomy model, with the
// meta-*.json files that the script writes beside them. They are not kept in the repository.
// Nothing is retouched here: a picture is only turned over (the floor reflection) and stored as
// WebP. The masks (the lit muscle in white) are only measured and are not stored.
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
// sharp comes with Astro and is not a dependency of its own.
const sharp = createRequire(require.resolve("astro/package.json"))("sharp");

const here = dirname(fileURLToPath(import.meta.url));
const from = process.argv[2];
if (!from) {
  console.error("Name the folder that holds the renders.");
  process.exit(1);
}
const out = join(here, "img");
await mkdir(out, { recursive: true });

// what the render script wrote about each pass: the cut of the frame it holds
const meta = {};
for (const f of await readdir(from))
  if (/^meta-.*\.json$/.test(f))
    Object.assign(meta, JSON.parse(await readFile(join(from, f), "utf8")));

const r4 = (n) => Math.round(n * 1e4) / 1e4;
// [left, top, width, height] of a pass inside its frame, as shares, measured from the top left
function box(pass) {
  const b = meta[pass]?.border;
  return b ? [b[0], 1 - b[3], b[2] - b[0], b[3] - b[1]].map(r4) : [0, 0, 1, 1];
}

// frame: how many pixels wide the whole camera frame may be in this picture
async function store(pass, name, { flip = false, frame = 1400 } = {}) {
  const file = join(from, `${pass}.png`);
  if (!existsSync(file)) throw new Error(`No render named ${pass}.png`);
  const b = box(pass);
  let picture = sharp(file);
  const { width } = await picture.metadata();
  const most = Math.round(frame * b[2]);
  if (width > most) picture = picture.resize({ width: most });
  if (flip) picture = picture.flip();
  const info = await picture
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toFile(join(out, `${name}.webp`));
  console.log(
    `${name}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} kB`,
  );
  return { src: `img/${name}.webp`, box: b };
}

// where the lit muscle shows in a mask: its middle and its size in the frame, and how much shows
async function lit(pass) {
  const { data, info } = await sharp(join(from, `${pass}.png`))
    .removeAlpha()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let x0 = info.width;
  let y0 = info.height;
  let x1 = -1;
  let y1 = -1;
  let n = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[y * info.width + x] > 128) {
        n++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  const [l, t, w, h] = box(pass);
  // pixels as a share of the whole frame, so that views can be compared
  const area = (n / (info.width * info.height)) * w * h;
  if (n === 0) return { mid: null, pin: null, size: [0, 0], area: 0 };
  // where the pin stands: on the muscle, 28% of the way down, in the middle of its widest part
  // there. This is above the middle, so the name card stays clear of the view controls.
  const py = Math.round(y0 + (y1 - y0) * 0.28);
  let run = [x0, x0];
  let start = -1;
  for (let x = 0; x <= info.width; x++) {
    const on = x < info.width && data[py * info.width + x] > 128;
    if (on && start < 0) start = x;
    if (!on && start >= 0) {
      if (x - start > run[1] - run[0]) run = [start, x];
      start = -1;
    }
  }
  return {
    pin: [
      l + ((run[0] + run[1]) / 2 / info.width) * w,
      t + (py / info.height) * h,
    ].map(r4),
    mid: [
      l + ((x0 + x1) / 2 / info.width) * w,
      t + ((y0 + y1) / 2 / info.height) * h,
    ].map(r4),
    size: [((x1 - x0) / info.width) * w, ((y1 - y0) / info.height) * h].map(r4),
    area,
  };
}

// the outline of what a render shows: [left, top, width, height] in the frame, from its alpha
async function extent(pass) {
  const { data, info } = await sharp(join(from, `${pass}.png`))
    .ensureAlpha()
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });
  let x0 = info.width;
  let y0 = info.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[y * info.width + x] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  const [l, t, w, h] = box(pass);
  return [
    l + (x0 / info.width) * w,
    t + (y0 / info.height) * h,
    ((x1 - x0 + 1) / info.width) * w,
    ((y1 - y0 + 1) / info.height) * h,
  ].map(r4);
}

const VIEWS = { front: "", back: "-back", left: "-left", right: "-right" };
// under 4% of the best side nothing can be pointed at; under 40% the muscle hardly shows
const how = (seen) => (seen < 0.04 ? "fully" : seen < 0.4 ? "hardly" : "");
const has = (pass) => existsSync(join(from, `${pass}.png`));
const pictures = {};
for (const [scope, pre] of [
  ["body", ""],
  ["arm", "r-"],
]) {
  pictures[scope] = { views: {} };
  // a single region is shown larger at rest, so its pictures keep more of the render
  const frame = scope === "arm" ? 2002 : 1400;
  // how much of the muscle shows from a side is compared with the side that shows most of it
  const masks = {};
  for (const [view, v] of Object.entries(VIEWS))
    masks[view] = await lit(`${pre}mask${v}`);
  const most = Math.max(...Object.values(masks).map((m) => m.area));
  for (const [view, v] of Object.entries(VIEWS)) {
    const m = masks[view];
    const seen = m.area / most;
    const one = {
      rest: await store(`${pre}rest${v}`, `${scope}-${view}-rest`, { frame }),
      lit: await store(`${pre}sel${v}`, `${scope}-${view}-biceps`, { frame }),
      // a muscle that does not show keeps the place where it lies
      mid: m.mid ?? meta[`${pre}sel${v}`].bicepsMid,
      pin: m.pin ?? meta[`${pre}sel${v}`].bicepsMid,
      size: m.size,
      hidden: how(seen),
      // what stands at rest in this view: the body or the region, by its own outline
      extent: await extent(`${pre}rest${v}`),
    };
    // the part around the muscle again, twice as fine: the camera comes close to it
    if (has(`${pre}detail${v}`))
      one.detail = await store(
        `${pre}detail${v}`,
        `${scope}-${view}-biceps-close`,
        { frame: 2800 },
      );
    // the part of the frame that a single region fills
    if (scope === "arm") one.region = one.rest.box;
    pictures[scope].views[view] = one;
  }
}
// the floor reflection is the same body seen by a camera mirrored in the floor, turned over. It
// continues the frame downwards: it starts at 89% of the frame height and is 34% of it high.
pictures.body.reflection = {
  ...(await store("refl", "body-front-reflection", { flip: true })),
  box: [0, 0.89, 1, 0.34],
};

// the comparison: the limb alone, once with the right muscle lit and once with the named one
pictures.limbs = {};
// each limb is measured in its own picture: what the body hides, the limb alone may show
const limbMasks = { a: {}, b: {} };
for (const [view, v] of Object.entries(VIEWS)) {
  limbMasks.a[view] = await lit(`limb-a-mask${v}`);
  limbMasks.b[view] = await lit(`limb-b-mask${v}`);
}
const mostOf = (set) => Math.max(...Object.values(set).map((m) => m.area));
const limb = (m, most, fallback) => ({
  mid: m.mid ?? fallback,
  pin: m.pin ?? fallback,
  size: m.size,
  hidden: how(m.area / most),
});
for (const [view, v] of Object.entries(VIEWS)) {
  pictures.limbs[view] = {
    right: {
      ...(await store(`limb-a${v}`, `limb-${view}-biceps`, { frame: 2002 })),
      ...limb(
        limbMasks.a[view],
        mostOf(limbMasks.a),
        meta[`limb-a${v}`].bicepsMid,
      ),
    },
    named: {
      ...(await store(`limb-b${v}`, `limb-${view}-brachialis`, {
        frame: 2002,
      })),
      ...limb(
        limbMasks.b[view],
        mostOf(limbMasks.b),
        meta[`limb-b${v}`].brachMid,
      ),
    },
  };
}
// numbers that hold for every camera: the top of the head and the floor under the feet
pictures.frame = {
  head: meta.sel.head[1],
  floor: meta.sel.floor[1],
  ratio: 2 / 3,
};

await writeFile(
  join(out, "pictures.js"),
  `// Written by make-images.mjs from the render data. All numbers are shares of the 2:3 camera frame:\n// box is [left, top, width, height] of a picture, extent is the outline of what stands at rest, mid and size\n// describe the lit muscle, pin is where its pin stands, hidden says how much of the muscle shows from that side.\nwindow.STAGE_PICTURES = ${JSON.stringify(pictures, null, 2)};\n`,
);
console.log("img/pictures.js");
