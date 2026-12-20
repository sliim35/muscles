import { defineCollection } from "astro:content";
import { loadAll } from "./data/load.mjs";
import { checkMuscles, muscleSchema } from "./data/muscle-schema.mjs";

// One record per muscle, shared by the model, lessons and quizzes (docs/specs/3-muscle-data.md).
// The loader runs the whole-list check, so a bad record stops `astro build` and `astro dev`.
const muscles = defineCollection({
  loader: () => {
    const data = loadAll();
    const problems = checkMuscles(data);
    if (problems.length)
      throw new Error(`Muscle data failed:\n- ${problems.join("\n- ")}`);
    return data.muscles;
  },
  schema: muscleSchema,
});

export const collections = { muscles };
