// The muscle list of the atlas and the search over it. No three.js here, so the unit tests can load it.

export type Lang = "ru" | "en";

export interface MuscleEntry {
  id: string;
  names: { ru: string; en: string; la: string };
  /** `from-model` has meshes in the files, `missing` has none and is shown as missing. */
  state: "from-model" | "missing";
  /** `partial`: the model has only some parts of this muscle. */
  coverage: "complete" | "partial" | "missing";
  /** The manifest's reason code for a muscle that is not complete. */
  coverageReason?: string | undefined;
}

export interface ManifestMesh {
  id: string;
  layer: "muscles" | "bones" | "context" | "attachments";
  file: number;
  muscleId?: string;
  bounds: { min: [number, number, number]; max: [number, number, number] };
}

export interface Manifest {
  files: { path: string; layer: string; bytes: number }[];
  muscles: { id: string; state: string; meshes: string[] }[];
  meshes: ManifestMesh[];
}

/** Lower case, no accents, "ё" as "е", one space between words. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ё", "е")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Every word of the query must start a word of one of the three names. An empty query lists everything. */
export function searchMuscles(
  list: readonly MuscleEntry[],
  query: string,
): MuscleEntry[] {
  const words = normalise(query).split(" ").filter(Boolean);
  if (words.length === 0) return [...list];
  return list.filter((m) => {
    const names = [m.names.ru, m.names.en, m.names.la].map(normalise);
    return words.every((w) =>
      names.some((n) => n.split(" ").some((part) => part.startsWith(w))),
    );
  });
}

/** "Musculus biceps brachii" becomes "m. biceps brachii", for the label beside the muscle. */
export function shortLatin(latin: string): string {
  return latin
    .replace(/^Musculus /, "m. ")
    .replace(/^Musculi /, "mm. ")
    .replace(/^M\. /, "m. ");
}

/** The entry after or before `id`, wrapping around. With no current entry: the first (next) or the last (previous). */
export function stepMuscle(
  list: readonly MuscleEntry[],
  id: string | null,
  direction: 1 | -1,
): MuscleEntry | undefined {
  if (list.length === 0) return undefined;
  const at = list.findIndex((m) => m.id === id);
  if (at < 0) return direction === 1 ? list[0] : list[list.length - 1];
  return list[(at + direction + list.length) % list.length];
}

export function fill(
  template: string,
  values: Record<string, string | number>,
) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
}

/**
 * The attachment areas the screen may draw. An area that is not `reviewed` is never shown: some are wrong
 * (docs/specs/6-arm-export.md). Today none is reviewed, and the screen loads no attachment file at all.
 */
export function reviewedAreas<T extends { layer: string; review?: string }>(
  meshes: readonly T[],
): T[] {
  return meshes.filter(
    (m) => m.layer === "attachments" && m.review === "reviewed",
  );
}

/** The layers of the model the screen loads. The attachment files are never loaded (see `reviewedAreas`). */
export const LOADED_LAYERS = ["muscles", "bones", "context"] as const;

/** The files of the manifest the stage downloads. */
export function filesToLoad<T extends { layer: string }>(files: T[]): T[] {
  return files.filter((f) =>
    (LOADED_LAYERS as readonly string[]).includes(f.layer),
  );
}
