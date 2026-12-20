// Turns typed text and printed names into the same plain words, so they can be compared.
// Pure functions. Nothing here is shown to a learner.

/** Latin and Cyrillic letters that look alike. Both sides map to one Latin letter. */
const LOOK_ALIKE: Record<string, string> = {
  a: "a",
  c: "c",
  e: "e",
  o: "o",
  p: "p",
  x: "x",
  y: "y",
  k: "k",
  m: "m",
  t: "t",
  h: "h",
  b: "b",
  а: "a",
  с: "c",
  е: "e",
  о: "o",
  р: "p",
  х: "x",
  у: "y",
  к: "k",
  м: "m",
  т: "t",
  н: "h",
  в: "b",
};

/** Words that only say "muscle". Optional in an answer. */
export const GENERIC_WORDS = [
  "musculus",
  "musculi",
  "m",
  "mm",
  "muscle",
  "muscles",
  "мышца",
  "мышцы",
];

/** The longest answer that is looked at. Anything longer is not a muscle name. */
export const MAX_TEXT_LENGTH = 200;
export const MAX_WORDS = 12;

const BREVE_PLACEHOLDER = "\uE000";

/**
 * Lower case, e for ё, no combining marks (but й stays), one hyphen kind, no apostrophes,
 * every other mark and space is a word break. Hyphens stay inside words.
 */
export function fold(text: string): string {
  const s = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/й/g, BREVE_PLACEHOLDER)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(new RegExp(BREVE_PLACEHOLDER, "g"), "й")
    .replace(/\p{Cf}/gu, "")
    .replace(/[\u2010-\u2015\u2212\u2043\uFE58\uFE63\uFF0D]/g, "-")
    .replace(/['\u2018\u2019\u201B\u02BC`\u00B4\u2032]/g, "")
    .replace(/[^\p{L}\p{N}-]+/gu, " ");
  return s
    .split(" ")
    .map((w) => w.replace(/-+/g, "-").replace(/^-|-$/g, ""))
    .filter((w) => w !== "")
    .join(" ");
}

/** Maps look-alike letters of both scripts to one Latin letter. */
export function skeleton(word: string): string {
  let out = "";
  for (const ch of word) out += LOOK_ALIKE[ch] ?? ch;
  return out;
}

const GENERIC_SKELETONS = new Set(GENERIC_WORDS.map(skeleton));
/** The generic words that are long enough to be repaired after one typo. */
export const FUZZY_GENERICS = GENERIC_WORDS.filter((w) => w.length >= 5).map(
  skeleton,
);

export function isGeneric(word: string): boolean {
  return GENERIC_SKELETONS.has(word);
}

/** The text with brackets taken off, and without the bracketed part when something is left. */
function bracketVariants(text: string): string[] {
  if (!/[()[\]]/.test(text)) return [text];
  const kept = text.replace(/[()[\]]/g, " ");
  const left = text.replace(/\([^)]*\)|\[[^\]]*\]/g, " ");
  return fold(left) !== "" && left !== kept ? [kept, left] : [kept];
}

/** Every way to read each hyphen as a break or as nothing, capped for safety. */
function hyphenReadings(word: string, all: boolean): string[] {
  if (!word.includes("-")) return [word];
  const parts = word.split("-");
  if (!all || parts.length > 5) return [parts.join(" "), parts.join("")];
  let out = [parts[0] ?? ""];
  for (const part of parts.slice(1))
    out = out.flatMap((o) => [`${o} ${part}`, `${o}${part}`]);
  return out;
}

/**
 * All readings of a text as lists of words: look-alike letters folded, the generic words
 * removed. A printed form gets every hyphen reading; a typed answer gets two (all breaks, no
 * breaks), which meets any of them because a typed hyphen can also be typed as a space.
 */
export function readings(text: string, printed: boolean): string[][] {
  const seen = new Set<string>();
  const out: string[][] = [];
  for (const variant of bracketVariants(text)) {
    const folded = fold(variant);
    if (folded === "") continue;
    let lists: string[][] = [[]];
    for (const word of folded.split(" ")) {
      const forms = hyphenReadings(word, printed);
      lists = lists.flatMap((l) => forms.map((f) => [...l, f]));
    }
    for (const list of lists) {
      const words = list
        .join(" ")
        .split(" ")
        .map(skeleton)
        .filter((w) => w !== "" && !isGeneric(w));
      const key = words.join(" ");
      if (words.length === 0 || seen.has(key)) continue;
      seen.add(key);
      out.push(words);
    }
  }
  return out;
}
