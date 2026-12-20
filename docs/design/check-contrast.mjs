// Checks the colour pairs the design relies on against WCAG 2.2 AA.
// Run from the repository root: node docs/design/check-contrast.mjs
// It reads css/tokens.css, prints every pair and fails if one is under its limit.
// Text needs 4.5:1. Borders of controls, focus rings, icons and the marks that tell
// muscle states apart need 3:1.
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = await readFile(join(here, "css/tokens.css"), "utf8");
const tokens = Object.fromEntries(
  [...css.matchAll(/--c-([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [
    m[1],
    m[2],
  ]),
);

const channel = (value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel(n >> 16) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const TEXT = 4.5;
const MARK = 3;

// [foreground, background, limit, where the pair is used]
const pairs = [
  ["text", "panel", TEXT, "body text on a panel"],
  ["text", "page", TEXT, "body text on the page and the stage"],
  ["text", "inset", TEXT, "text on a hovered row"],
  ["text", "action-tint", TEXT, "text on the open row"],
  ["text-soft", "panel", TEXT, "secondary text on a panel"],
  ["text-soft", "page", TEXT, "secondary text on the page"],
  ["text-soft", "inset", TEXT, "secondary text on a hovered row"],
  ["text-soft", "action-tint", TEXT, "secondary text on the open row"],
  ["on-shell", "shell", TEXT, "text on the top bar"],
  ["on-shell-soft", "shell", TEXT, "quiet text on the top bar"],
  ["on-action", "action", TEXT, "label of the main button"],
  ["on-action", "action-hover", TEXT, "label of the main button, hovered"],
  ["action", "panel", TEXT, "links and quiet buttons on a panel"],
  ["action", "page", TEXT, "links on the page"],
  ["action", "action-tint", TEXT, "links on the open row"],
  ["right-text", "right-tint", TEXT, "the word Correct on its tint"],
  ["right-text", "panel", TEXT, "green text on a panel"],
  ["wrong-text", "wrong-tint", TEXT, "the word Not correct on its tint"],
  ["wrong-text", "panel", TEXT, "error text under a field"],
  [
    "partly-text",
    "partly-tint",
    TEXT,
    "the words Nearly correct on their tint",
  ],
  ["partly-text", "panel", TEXT, "amber text on a panel"],
  ["panel", "right", TEXT, "number inside the green part of a bar"],
  ["panel", "wrong-text", TEXT, "sign and letter on a wrong pin"],
  ["text", "partly", TEXT, "number inside the amber part of a bar"],
  ["on-action", "text-soft", TEXT, "dash on the sign of the No answer band"],
  ["text-soft", "inset", MARK, "border of the No answer band on its fill"],
  ["line-strong", "panel", MARK, "border of a field or button on a panel"],
  ["line-strong", "page", MARK, "border of a control on the stage"],
  ["focus", "panel", MARK, "focus ring on a panel"],
  ["focus", "page", MARK, "focus ring on the page"],
  ["focus-on-shell", "shell", MARK, "focus ring on the top bar"],
  ["highlight", "muscle", MARK, "highlighted muscle beside a resting muscle"],
  ["highlight", "bone", MARK, "highlighted muscle beside bone"],
  ["highlight", "page", MARK, "highlighted muscle on the stage"],
  ["highlight", "selected", MARK, "outline of a selected muscle on its fill"],
  ["right", "muscle", MARK, "correct muscle beside a resting muscle"],
  ["right", "bone", MARK, "correct muscle beside bone"],
  ["wrong-edge", "muscle", MARK, "edge of a wrong muscle beside a resting one"],
  ["wrong-edge", "bone", MARK, "edge of a wrong muscle beside bone"],
  ["wrong", "page", MARK, "wrong muscle on the stage"],
  ["muscle-edge", "page", MARK, "outline of a resting muscle on the stage"],
  ["muscle-edge", "bone", MARK, "outline of a resting muscle on bone"],
  ["bone-edge", "page", MARK, "outline of bone on the stage"],
  ["text", "muscle", MARK, "hover outline and pin line over a muscle"],
];

// Pairs the design forbids because they fail. Listed so nobody has to find that out again.
const forbidden = [
  [
    "text",
    "wrong",
    "text on the vermilion fill: use wrong-text on a tint or a panel",
  ],
  ["panel", "wrong", "light text on the vermilion fill"],
  ["panel", "partly", "light text on the amber fill: use text"],
];

let failed = 0;
for (const [fg, bg, limit, where] of pairs) {
  if (!tokens[fg] || !tokens[bg]) {
    console.log(`MISSING  ${fg} or ${bg} is not in tokens.css`);
    failed += 1;
    continue;
  }
  const ratio = contrast(tokens[fg], tokens[bg]);
  const ok = ratio >= limit;
  if (!ok) failed += 1;
  console.log(
    `${ok ? "ok  " : "FAIL"}  ${ratio.toFixed(2).padStart(5)} (needs ${limit})  ${fg} on ${bg}: ${where}`,
  );
}
console.log("\nNot allowed, for the record:");
for (const [fg, bg, why] of forbidden) {
  console.log(
    `      ${contrast(tokens[fg], tokens[bg]).toFixed(2).padStart(5)}  ${fg} on ${bg}: ${why}`,
  );
}

if (failed > 0) {
  console.error(`\n${failed} pair(s) are under the limit.`);
  process.exit(1);
}
console.log(`\nAll ${pairs.length} pairs pass.`);
