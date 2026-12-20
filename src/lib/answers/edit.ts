// One-letter edits between words, and the neighbours of a word in a vocabulary.

/** True when the words differ by exactly one deleted, added, changed or swapped letter. */
export function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return false;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return (
      i + 1 < la &&
      a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2)
    );
  }
  return la > lb
    ? a.slice(i + 1) === b.slice(i)
    : b.slice(i + 1) === a.slice(i);
}

function deletions(word: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < word.length; i++)
    out.push(word.slice(0, i) + word.slice(i + 1));
  return out;
}

/** Builds a lookup once. `near(t)` lists the vocabulary words one edit away from `t`, sorted. */
export function makeNeighbours(
  words: Iterable<string>,
): (typed: string) => string[] {
  const vocabulary = new Set(words);
  const byDeletion = new Map<string, string[]>();
  const add = (key: string, word: string) => {
    const list = byDeletion.get(key);
    if (list) list.push(word);
    else byDeletion.set(key, [word]);
  };
  for (const word of vocabulary) {
    add(word, word);
    for (const d of deletions(word)) add(d, word);
  }
  return (typed) => {
    const found = new Set<string>();
    const keys = [typed, ...deletions(typed)];
    for (const key of keys)
      for (const w of byDeletion.get(key) ?? [])
        if (withinOneEdit(typed, w)) found.add(w);
    for (let i = 0; i + 1 < typed.length; i++) {
      const swapped =
        typed.slice(0, i) + typed[i + 1] + typed[i] + typed.slice(i + 2);
      if (vocabulary.has(swapped) && swapped !== typed) found.add(swapped);
    }
    return [...found].sort();
  };
}
