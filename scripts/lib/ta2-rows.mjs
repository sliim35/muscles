// Reads which row numbers exist in the text layer of the official TA2 Part 2. It keeps no names.
// Row numbers only: the official table is CC BY-ND 4.0 and must not be copied.

const FOOTER = /FIPAT\.library\.dal\.ca TA2, Part 2 \d+/g;
// A row starts with its number. Rows for variable structures start with a bracket: "2112 (Musculus ...)".
const ROW = /^[([]?(\d{1,4})(?= |$)/;

/**
 * Finds rows `first` to `last`, each exactly once and in order; a row number that comes again throws.
 * A row number that comes too early throws too. A line that starts with a number outside `first` to `last` (a page number,
 * an endnote number, a wrapped line) belongs to the row above. Reading stops at the ENDNOTES heading. Anything else throws.
 * @returns {{id: number, hasTerm: boolean}[]} `hasTerm` is false for a row that prints only its number.
 */
export function parseOfficialRows(text, { first, last }) {
  const rows = [];
  let seenEnd = false;
  for (const raw of text.split(/\r?\n/)) {
    if (/^ENDNOTES\s*$/.test(raw)) {
      seenEnd = true;
      break;
    }
    const line = raw.replace(FOOTER, " ").trim();
    const next = rows.length ? rows[rows.length - 1].id + 1 : first;
    const m = ROW.exec(raw.replace(FOOTER, " ").trimStart());
    if (m && rows.length && Number(m[1]) >= first && Number(m[1]) < next)
      throw new Error(`row ${Number(m[1])} appears twice`);
    if (m && rows.length && Number(m[1]) > next && Number(m[1]) <= last)
      throw new Error(`row ${Number(m[1])} comes before row ${next}`);
    if (m && Number(m[1]) === next) {
      rows.push({ id: next, body: line.slice(m[0].length).trim() });
    } else if (rows.length && line) {
      rows[rows.length - 1].body += ` ${line}`;
    }
  }
  if (!seenEnd) throw new Error("no ENDNOTES heading: the file is not Part 2");
  const lastId = rows.length ? rows[rows.length - 1].id : null;
  if (rows.length === 0 || rows[0].id !== first || lastId !== last)
    throw new Error(
      `expected rows ${first} to ${last}, found ${rows.length ? `${rows[0].id} to ${lastId}` : "none"}`,
    );
  return rows.map(({ id, body }) => ({ id, hasTerm: body.length > 0 }));
}

/** Sorted, merged [from, to] ranges that hold exactly these numbers. */
export function toRanges(numbers) {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const ranges = [];
  for (const n of sorted) {
    const tail = ranges[ranges.length - 1];
    if (tail && n === tail[1] + 1) tail[1] = n;
    else ranges.push([n, n]);
  }
  return ranges;
}
