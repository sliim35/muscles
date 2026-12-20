// Finds a pinned, git-ignored file under vendor-models/: the explicit path, then this checkout, then
// the main checkout (a worktree keeps its vendor-models in the main checkout).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

export function findVendorFile(root, rel, explicit) {
  if (explicit) return explicit;
  const places = [join(root, rel)];
  try {
    const common = execFileSync(
      "git",
      ["rev-parse", "--path-format=absolute", "--git-common-dir"],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    places.push(join(dirname(common), rel));
  } catch {
    // Not a git checkout: only the first place applies.
  }
  const found = places.find((p) => existsSync(p));
  if (!found)
    throw new Error(`${rel} not found. Looked in: ${places.join(", ")}`);
  return found;
}
