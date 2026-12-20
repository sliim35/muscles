// Finds the pinned, git-ignored TA2.csv: the explicit path, then this checkout, then the main checkout
// (a worktree keeps its vendor-models in the main checkout).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const REL = "vendor-models/z-anatomy/4a317a3b/TA2.csv";

export function findTa2Csv(root, explicit) {
  if (explicit) return explicit;
  const places = [join(root, REL)];
  try {
    const common = execFileSync(
      "git",
      ["rev-parse", "--path-format=absolute", "--git-common-dir"],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    places.push(join(dirname(common), REL));
  } catch {
    // Not a git checkout: only the first place applies.
  }
  const found = places.find((p) => existsSync(p));
  if (!found)
    throw new Error(`TA2.csv not found. Looked in: ${places.join(", ")}`);
  return found;
}
