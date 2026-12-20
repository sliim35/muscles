// The muscle list of the atlas, built at build time from the two checked data files: the muscle records (names) and
// the model manifest (which muscles have a shape). Nothing here is typed in by hand.
import manifest from "../../public/models/manifest.json";
import type { MuscleEntry } from "../components/viewer/data";
import muscles from "../data/muscles.json";

interface Record_ {
  id: string;
  region: string;
  names: { la: { text: string }; en: { text: string }; ru: { text: string } };
}

export function atlasMuscles(): MuscleEntry[] {
  const state = new Map(
    (manifest.muscles as { id: string; state: string }[]).map((m) => [
      m.id,
      m.state,
    ]),
  );
  const coverage = new Map(
    (manifest.muscles as { id: string; coverage: string }[]).map((m) => [
      m.id,
      m.coverage,
    ]),
  );
  const reason = new Map(
    (manifest.muscles as { id: string; coverageReason?: string }[]).map((m) => [
      m.id,
      m.coverageReason,
    ]),
  );
  return (muscles as Record_[])
    .filter((m) => state.has(m.id))
    .map((m) => ({
      id: m.id,
      names: { ru: m.names.ru.text, en: m.names.en.text, la: m.names.la.text },
      state: state.get(m.id) === "missing" ? "missing" : "from-model",
      coverage: (coverage.get(m.id) ?? "complete") as MuscleEntry["coverage"],
      coverageReason: reason.get(m.id),
    }));
}
