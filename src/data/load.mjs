// Reads the data files. Used by the check script, the content collection and the tests.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const read = (name) => JSON.parse(readFileSync(join(dir, name), "utf8"));

export function loadAll() {
  const index = read("ta2-row-index.json");
  return {
    muscles: read("muscles.json"),
    unresolved: read("unresolved.json"),
    sources: read("sources.json"),
    ta2: read("ta2-muscle-chapter.json").rows,
    expected: read("expected-counts.json"),
    approved: read("approved-muscles.json"),
    corrections: read("ta2-corrections.json"),
    rowIndex: {
      official: index.official.ranges,
      zAnatomy: index.zAnatomy.ranges,
    },
  };
}
