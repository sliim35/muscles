// Item IDs: <muscle ID>/<question ID>. The formats follow docs/specs/3-muscle-data.md:
// a muscle is `ta2-NNNN` or `added-<words>`, a fact ID is letters, a dash and digits,
// and the three name questions cannot clash with a fact ID because they end in letters.
const ITEM_ID = /^(ta2-\d{4}|added-[a-z-]+)\/([a-z]+-[0-9]+|name-(la|ru|en))$/;

export function isItemId(value: unknown): value is string {
  return typeof value === "string" && ITEM_ID.test(value);
}

export function checkItemId(value: unknown): asserts value is string {
  if (!isItemId(value))
    throw new RangeError(
      `Not an item ID (muscle ID/question ID): ${String(value)}`,
    );
}
