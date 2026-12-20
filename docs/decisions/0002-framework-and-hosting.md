# 0002. Framework and hosting: static Astro on Cloudflare Workers

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [research](../research/02-cloudflare-and-framework.md)

## Decision

- **Astro 7, static output.** Every lesson is a prerendered page in Russian and English. The 3D viewer will be one React island that persists across pages.
- **Cloudflare Workers static assets**, with no Worker code. Do not add the Astro Cloudflare adapter or the Cloudflare Vite plugin: both are mid-transition, and static files need neither.
- **Replaced by [decision 0006](0006-releases-and-previews.md) for now: the 3D files are served with the site and R2 waits.** Original text: **3D models on Cloudflare R2** with hashed file names, because static assets are limited to 25 MiB per file. The model address stays configurable.
- **Progress in IndexedDB**, with export and import from the first release.
- **pnpm, Biome, Playwright, Wrangler**, all pinned. Vitest is added with the first main function that needs a unit test.

## Why

Most pages are text that should be searchable and fast, and only the viewer needs heavy JavaScript. Astro also checks content against a schema during the build, so a muscle with a missing name or source can fail before it ships.

## Alternatives

React Router 8 is the fallback. TanStack Start had open prerendering problems with Cloudflare, and a plain Vite app would need its own prerendering.

## What would change this

The persistent 3D canvas is the main risk, because Safari has lost it between pages before. If it fails on a real iPhone or iPad after 20 page changes, move to React Router 8. Content, viewer and model files carry over.

## Notes

- `astro preview` moves to the background when an agent starts it, so the tests use `wrangler dev`, which is also closer to production.
- The site address is `muscles.mdvoy.org`, set up on 2026-12-20 ([spec 8](../specs/8-deploy.md)).
