// Lets a test import the app's TypeScript files that name their neighbours without an extension ("./data").
import { register } from "node:module";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (error) {
    if (specifier.startsWith(".") && !/\\.[a-z]+$/.test(specifier))
      return next(specifier + ".ts", context);
    throw error;
  }
}`),
  import.meta.url,
);
