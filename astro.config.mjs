import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

// Static output only: no Cloudflare adapter and no Cloudflare Vite plugin (docs/decisions/0002).
export default defineConfig({
  site: "https://muscles.mdvoy.org",
  trailingSlash: "always",
  i18n: {
    locales: ["ru", "en"],
    defaultLocale: "ru",
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  integrations: [
    react(),
    sitemap({ i18n: { defaultLocale: "ru", locales: { ru: "ru", en: "en" } } }),
  ],
});
