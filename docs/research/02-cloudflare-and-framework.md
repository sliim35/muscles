# Cloudflare and framework choice

Checked on 2026-12-20 against live docs, package registries and issue trackers. Prices are USD.
**Unverified** marks anything I could not confirm. **Judgement** marks my own opinion.

## 1. Recommendation

**Build a static Astro 7 site with one persistent React island for the 3D viewer. Deploy it to Cloudflare Workers static assets, and serve the GLB models from R2 on a custom domain.** _(Replaced by [decision 0006](../decisions/0006-releases-and-previews.md): the models are served with the site and R2 waits.)_

- Prerender every lesson page in Russian and English. Use no Astro Cloudflare adapter and no Worker code at first.
- Keep progress in IndexedDB, with export and import from day one.
- Add a small `/api/*` Worker with D1 only when sync is really needed.
- Use GitHub Actions for tests and deploys, and Worker Previews for a URL per pull request. _(Replaced by [decision 0006](../decisions/0006-releases-and-previews.md): GitHub Actions only runs the tests; Cloudflare Workers Builds deploys and makes the Previews.)_

Two things must be tested before building on this:

1. **The canvas surviving navigation on a real iPhone or iPad** (section 4.2).
2. **Access from Russia.** In June 2025 Cloudflare reported that Russian ISPs cut its traffic after about 16 KB per asset. I found no source confirming the status in late 2026 (section 8).

## 2. Cloudflare platform

### 2.1 Workers or Pages

Use Workers. The Pages landing page now says: "For new static sites and full-stack applications, start with Cloudflare Workers" ([Pages](https://developers.cloudflare.com/pages/)). Workers also has features Pages lacks, such as Durable Objects, Cron Triggers and fuller observability ([migration guide](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)).

### 2.2 Limits that matter

| Limit                           | Free            | Paid ($5/month minimum)     | Source                                                                                      |
| ------------------------------- | --------------- | --------------------------- | ------------------------------------------------------------------------------------------- |
| Size of one static asset        | 25 MiB          | 25 MiB                      | [limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets)          |
| Static files per Worker version | 20,000          | 100,000                     | [limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets)          |
| Static asset requests           | Free, unlimited | Free, unlimited             | [billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| Requests that run Worker code   | 100,000/day     | 10M/month, then $0.30/M     | [pricing](https://developers.cloudflare.com/workers/platform/pricing/)                      |
| CPU per request                 | 10 ms           | 30 s default, 5 min maximum | [limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time)               |
| Worker size, uncompressed       | 64 MiB          | 64 MiB                      | [limits](https://developers.cloudflare.com/workers/platform/limits/#worker-size)            |
| Worker memory                   | 128 MB          | 128 MB                      | [limits](https://developers.cloudflare.com/workers/platform/limits/#memory)                 |
| Worker startup                  | 1 s             | 1 s                         | [limits](https://developers.cloudflare.com/workers/platform/limits/#worker-startup-time)    |
| `_headers` rules                | 100             | 100                         | [limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets)          |

- **Worker size:** only the uncompressed size counts now; there is no compressed limit ([limits](https://developers.cloudflare.com/workers/platform/limits/#worker-size)). Older advice about small compressed limits is out of date.
- **Server rendering on the free plan is tight.** Cloudflare says heavier work, including server-side rendering, typically uses 10–20 ms of CPU, against a 10 ms free limit ([limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time)). Prerendering avoids this.

### 2.3 Tooling is changing this month

This is the main trap for coding agents, because most examples predate it.

- `@cloudflare/vite-plugin` 2.0.0 was published on 2026-12-08; `latest` is 2.2.0 ([npm](https://registry.npmjs.org/@cloudflare/vite-plugin)).
- Version 2 reads `cloudflare.config.ts` and **does not load `wrangler.jsonc`**. Wrangler cannot deploy what it builds; the new `cf` CLI does ([v1 to v2](https://developers.cloudflare.com/workers/vite-plugin/v2-beta/)).
- `@astrojs/cloudflare` 15 requires plugin v2. It fails the build if it finds a Wrangler file but no `cloudflare.config.ts` ([changelog](https://github.com/withastro/astro/blob/main/packages/integrations/cloudflare/CHANGELOG.md)).
- Cloudflare's TanStack Start guide still shows `wrangler.jsonc` with an unpinned plugin install ([guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/)), which now resolves to v2.
- Wrangler is still documented as the CLI for `wrangler.jsonc` projects, and `cf migrate` converts them ([cf](https://developers.cloudflare.com/cf/), [migrate](https://developers.cloudflare.com/cf/wrangler/migrate/)).

A fully static Astro site needs neither the adapter nor the Vite plugin. Cloudflare documents this setup with a plain `wrangler.jsonc` ([Astro guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/#if-you-have-a-static-site)), so the project can skip this transition.

## 3. Where to put the 3D models

| Topic           | Workers static assets                                                                                                                                      | R2 with a custom domain                                                                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File size       | 25 MiB each ([limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets))                                                           | About 5 TiB per object ([limits](https://developers.cloudflare.com/r2/platform/limits/))                                                                |
| Cost            | Free, unlimited requests ([billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/))                                     | 10 GB stored and 10M reads/month free; egress free ([pricing](https://developers.cloudflare.com/r2/pricing/))                                           |
| Range requests  | Not supported: returns `200` with the whole file ([docs](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests)) | Served from Cloudflare's cache as `206` ([docs](https://developers.cloudflare.com/cache/reference/range-requests/))                                     |
| Default caching | `max-age=0, must-revalidate`; override in `_headers` ([docs](https://developers.cloudflare.com/workers/static-assets/headers/))                            | `.glb` is **not** cached by default, so a Cache Rule is needed ([extensions](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)) |
| CORS            | None needed on the same origin                                                                                                                             | Bucket CORS policy needed ([docs](https://developers.cloudflare.com/r2/buckets/cors/))                                                                  |
| After a deploy  | Old files are gone unless re-uploaded ([version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/))                   | Old files stay until deleted                                                                                                                            |
| HTTP/3          | Not checked                                                                                                                                                | Not available on R2 custom domains ([docs](https://developers.cloudflare.com/r2/buckets/public-buckets/#http-protocol-support))                         |

**Use R2 (judgement).** Models change on a different schedule from the site and would bloat Git. Pages already open after a deploy also keep working, because old model files stay available. If the whole set ends up small, static assets are simpler and also fine.

How to set it up:

- **Domain:** use a custom domain such as `models.<domain>`. The `r2.dev` address is rate limited and not meant for production ([limits](https://developers.cloudflare.com/r2/platform/limits/)).
- **Filenames:** put a content hash in the name, for example `arm-left.3f9a1c.glb`, and never overwrite a file. Commit a typed `models.json` that maps regions to files, so a rollback also restores the matching models.
- **Caching:** set `Cache-Control: public, max-age=31536000, immutable` on upload. Add a Cache Rule for the hostname; the free plan allows 10 rules ([Cache Rules](https://developers.cloudflare.com/cache/how-to/cache-rules/)). Turn on Smart Tiered Cache, which is available on all plans ([tiered cache](https://developers.cloudflare.com/cache/how-to/tiered-cache/)).
- **CORS:** allow `GET` from `*`. The data is public, and previews use changing hostnames.
- **Mesh compression:** use Meshopt. three.js `GLTFLoader` supports both `EXT_meshopt_compression` and `KHR_meshopt_compression` ([source](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/loaders/GLTFLoader.js)).
- **HTTP compression:** Meshopt output is designed to be compressed again by gzip or similar ([meshoptimizer](https://meshoptimizer.org/gltf/)). GLB's type is not on Cloudflare's default compression list ([list](https://developers.cloudflare.com/speed/optimization/content/compression/)), so add a Compression Rule; the free plan allows 10 ([rules](https://developers.cloudflare.com/rules/compression-rules/)). **Unverified:** the actual saving on our models.
- **Range requests:** not needed if each region is its own file.

**Terms:** Cloudflare requires its paid services, naming the Developer Platform as an example, for serving large files through the CDN ([terms](https://www.cloudflare.com/service-specific-terms-application-services/)). R2 and Workers look like the intended route. **Unverified:** whether staying inside their free tiers fully satisfies that wording.

## 4. Framework comparison

### 4.1 Summary

Versions come from the npm registry on 2026-12-20. Ratings are judgement based on the evidence below.

|                              | Astro 7.5.2 + React                                    | TanStack Start 1.170.1             | React Router 8.5.5 | Vite 8.4.4 SPA                     |
| ---------------------------- | ------------------------------------------------------ | ---------------------------------- | ------------------ | ---------------------------------- |
| Bilingual prerendering       | Strong: built-in i18n routing, hreflang in the sitemap | Good, with open bugs               | Good               | Weak: needs its own prerender step |
| Canvas across navigation     | Works, but must be tested                              | Natural: keep it in a layout route | Natural            | Natural                            |
| JavaScript on text pages     | Only the islands                                       | Whole React app                    | Whole React app    | Whole React app                    |
| Cloudflare fit               | Best: plain static files                               | Official, but in transition        | Official           | Simple                             |
| Agent-friendliness           | Strong                                                 | Medium                             | Good               | Good                               |

### 4.2 Astro with React islands

For:

- It has i18n routing with per-language fallbacks ([i18n](https://docs.astro.build/en/guides/internationalization/)), and the sitemap integration writes `hreflang` links ([sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/#i18n)). Google requires each language version to list itself and all the others ([Google](https://developers.google.com/search/docs/specialty/international/localized-versions)).
- Only components you mark are hydrated; the rest stays static HTML ([islands](https://docs.astro.build/en/concepts/islands/)).
- Content collections can validate each muscle record against a schema ([collections](https://docs.astro.build/en/guides/content-collections/)). A missing Russian, English or Latin name can then fail the build, which suits agent-written content.
- It offers a docs MCP server for coding agents ([AI guide](https://docs.astro.build/en/guides/build-with-ai/)) and documents Vitest and Playwright setups ([testing](https://docs.astro.build/en/guides/testing/)).

Against:

- The canvas persists only through `<ClientRouter />` and `transition:persist`, which keep an island's state across pages ([docs](https://docs.astro.build/en/guides/view-transitions/#maintaining-state)).
- This has broken before. Safari 18 lost the WebGL context on persisted canvases ([#15727](https://github.com/withastro/astro/issues/15727)); a fix was merged in March 2026 ([#15728](https://github.com/withastro/astro/pull/15728)). I confirmed the fix in an installed copy of Astro 7.3.2; I did not check 7.5.2 separately.
- A later release recreated persisted audio and video elements on navigation; that is closed ([#17749](https://github.com/withastro/astro/issues/17749)). It did not involve canvases, but it shows this code still changes.
- Islands do not share one React tree. The viewer, quiz and page need a small shared store and a typed message contract.

### 4.3 TanStack Start

For: stable ([overview](https://tanstack.com/start/latest/docs/framework/react/overview)), a natural home for a persistent canvas, strong typing, and built-in prerendering and sitemap ([SEO](https://tanstack.com/start/latest/docs/framework/react/guide/seo)).

Against, for a site made mostly of prerendered pages:

- Prerendering with the Cloudflare plugin has open failure reports: [#7481](https://github.com/TanStack/router/issues/7481) and [#6330](https://github.com/TanStack/router/issues/6330). A contributor could not reproduce #6330, and the project's own test app covers the combination, so it fails in some setups rather than all.
- A prerendered 404 page can go blank when served at another URL ([#9112](https://github.com/TanStack/router/issues/9112), open).
- That test app uses Cloudflare plugin v1 ([package.json](https://github.com/TanStack/router/blob/main/e2e/react-start/basic-cloudflare/package.json)). **Unverified:** whether Start works with plugin v2.

### 4.4 React Router 8

Prerendering is supported with the Cloudflare plugin, but SPA mode is not ([Cloudflare guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router/)). It is a sound middle option: a persistent canvas is easy and the framework is conventional. It ships React on every page. i18n and content validation would be ours to build.

### 4.5 Plain Vite SPA

This is the simplest way to build the viewer, but the weakest for search. Google can render JavaScript, yet still recommends server-side or pre-rendering because it is faster and not all bots run JavaScript ([Google](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)). Adding prerendering means rebuilding part of a framework.

### 4.6 Bundle cost

Measured from the published, unminified files, gzipped, before tree-shaking. Treat these as upper bounds.

| Package                                                    | Gzipped      |
| ---------------------------------------------------------- | ------------ |
| three 0.187.0, WebGL (`three.module.js` + `three.core.js`) | about 419 kB |
| react-dom 19.3.1 production client                         | about 110 kB |

three.js dominates wherever the viewer appears, so the choice of framework matters mainly on pages without it. Load the viewer lazily and show a static image first.

## 5. Progress storage and accounts

**Start local-only.** Store review history and card state in IndexedDB; Dexie 4.4.7 and `ts-fsrs` 6.0.1 are current on npm.

**Main weakness:** Safari deletes script-written storage, including IndexedDB, after 7 days without interaction with the site ([WebKit](https://webkit.org/tracking-prevention/)). A student returning from a holiday could lose everything. To reduce this:

- call `navigator.storage.persist()`. WebKit grants it by heuristics, such as being opened as a Home Screen web app ([WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/));
- offer file export and import in the first release, and tell users plainly where progress is stored.

**When sync is added:**

| Store           | Fit                             | Reason                                                                                                                                                                                                                                                         |
| --------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D1**          | Best default                    | Relational, with point-in-time recovery for 7 days (free) or 30 days (paid) ([limits](https://developers.cloudflare.com/d1/platform/limits/)). Free: 5M rows read and 100k written per day ([pricing](https://developers.cloudflare.com/d1/platform/pricing/)) |
| Durable Objects | Only for live multi-device sync | Strongly consistent storage per object ([storage options](https://developers.cloudflare.com/workers/platform/storage-options/)), but more to learn and operate                                                                                                 |
| KV              | Poor                            | Changes can take 60 seconds or more to appear elsewhere ([how KV works](https://developers.cloudflare.com/kv/concepts/how-kv-works/)); free plan allows 1,000 writes/day ([pricing](https://developers.cloudflare.com/kv/platform/pricing/))                   |

Store an append-only log of reviews with client-generated IDs and recompute card state from it. This makes merging two devices simple (judgement).

**Accounts, in order of preference:**

1. An anonymous sync code, with no email or name.
2. Better Auth, which supports D1 directly ([1.5 release](https://better-auth.com/blog/1-5)) and has an anonymous mode that can be linked to an account later ([plugin](https://better-auth.com/docs/plugins/anonymous)).

**Legal check before collecting emails:** since 1 July 2025 Russian law requires databases located in Russia when collecting Russian citizens' personal data, and this now covers processors too ([law-firm summary](https://denuo.legal/en/insights/news/250303/)). Get legal advice first. Local-only progress largely avoids the question.

## 6. CI/CD, previews and testing

### 6.1 GitHub Actions or Workers Builds

|                       | GitHub Actions                                                                                                                                                                                                                                                                                       | Workers Builds                                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Free allowance        | Free on standard runners for public repos ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). Private: $12/month included; 2-core Linux costs $0.006/min, so about 2,000 minutes ([rates](https://docs.github.com/en/billing/reference/actions-runner-pricing)) | 3,000 minutes/month, one build at a time, 20-minute limit ([limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)) |
| PR preview comment    | Short workflow step ([example](https://developers.cloudflare.com/workers/previews/examples/))                                                                                                                                                                                                        | Automatic for GitHub and GitLab                                                                                                                  |
| Block deploy on tests | Full control                                                                                                                                                                                                                                                                                         | Limited to what the build command runs (judgement)                                                                                               |

**Use GitHub Actions.** Browser tests need to gate the deploy. _(Replaced by [decision 0006](../decisions/0006-releases-and-previews.md): Cloudflare does not wait for the tests, so the rule on `main` gates the deploy.)_

### 6.2 Previews, rollback and secrets

- **Previews:** `wrangler preview` gives each branch a stable URL with its own settings. It needs Wrangler 4.135.0 or later and a `previews` block; the free plan allows 100 per Worker ([previews](https://developers.cloudflare.com/workers/previews/)). Do not use the older `wrangler versions upload` flow.
- **Preview privacy:** URLs are public by default; the `workers.dev` ones send `noindex` ([previews](https://developers.cloudflare.com/workers/previews/)).
- **Rollback:** `wrangler rollback` can return to any of the 100 most recent versions. It does not undo changes to D1 or R2 ([rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)).
- **Secrets:** CI needs only `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, with the token scoped as narrowly as possible ([docs](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)). Do not expose them to pull requests from forks.

### 6.3 Observability

- A site with no Worker code has no Worker logs. Use Cloudflare Web Analytics, which is free and says it collects no personal data ([about](https://developers.cloudflare.com/web-analytics/about/)).
- Report WebGL failures from the browser once the API exists: context lost, context creation failed, model load failed.
- With an API, the free plan includes 0.5 GB of logs per day, kept for 7 days ([pricing](https://developers.cloudflare.com/observability/pricing/)).

### 6.4 Testing WebGL in CI

CI runners have no GPU, so Chromium must use its software renderer. Automatic fallback is deprecated, so opt in explicitly ([Chromium docs](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md)):

```ts
// playwright.config.ts (excerpt)
use: {
  launchOptions: {
    args: ["--use-gl=angle", "--use-angle=swiftshader-webgl", "--enable-unsafe-swiftshader"],
  },
},
```

Test in layers (judgement):

1. **Vitest:** scheduling, quiz logic, content schema, and a check that every muscle ID exists in both the content and the model manifest.
2. **Playwright on state:** expose a small test hook with the selected muscle, loaded regions and camera target. Assert on that, not on pixels.
3. **A few screenshots:** one small fixture model, fixed camera, animation off. Rendering varies by OS and hardware, so create baselines in the same environment as CI ([Playwright](https://playwright.dev/docs/test-snapshots)).
4. **Real devices by hand:** software rendering says nothing about iPhone memory or frame rate.

**Unverified:** I did not run these flags on a GitHub runner.

## 7. Monthly cost

Assumptions, all guesses to replace with real data:

- 4 visits per user per month.
- 45 MB of models per user per month in 15 files (30 MB on first visit, plus some re-downloads).
- 2 GB stored in R2, including old versions.
- With sync: 20 API calls and 400 D1 rows written per user per month, doubled for one index.
- Domain registration and private-repo CI overage are excluded.

|                                            | 1k users                  | 50k users            |
| ------------------------------------------ | ------------------------- | -------------------- |
| Model traffic (egress is free)             | 45 GB                     | 2.25 TB              |
| R2 reads if nothing were cached (10M free) | 15,000                    | 750,000              |
| **Static site, local progress**            | **$0**                    | **$0**               |
| API calls                                  | 20,000                    | 1M, about 33,000/day |
| D1 rows written                            | 800,000, about 27,000/day | 40M, about 1.3M/day  |
| **With D1 sync**                           | **$0**                    | **About $5**         |

- At 50k users with sync, D1 writes pass the free 100,000/day, so the $5 plan is needed. Its 50M included rows cover the estimate with little room; extra rows cost $1 per million ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)). Batching reviews per session lowers API calls, not rows.
- R2 storage beyond 10 GB costs $0.0185/GB-month for new subscriptions from 1 January 2027, up from $0.015 ([pricing](https://developers.cloudflare.com/r2/pricing/)).
- R2 requires a subscription through a checkout step even for free use ([get started](https://developers.cloudflare.com/r2/get-started/)).

## 8. Risks

| Risk                                       | Evidence                                                                                                                                                                                                                                                                                                                                                                                             | Response                                                                                                                                                           |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Russian users cannot load the site**     | Cloudflare reported in June 2025 that ISPs let through only the first 16 KB of any asset, and that it cannot fix this ([blog](https://blog.cloudflare.com/russian-internet-users-are-unable-to-access-the-open-internet/)). A December 2025 article cites media reports of a 30% fall in Cloudflare traffic in Russia ([Habr](https://habr.com/ru/post/981454)). **Unverified:** status in late 2026 | Test from several Russian networks before committing. Keep the output fully static and the model base URL configurable, so a mirror on another host stays possible |
| Canvas lost between pages on Safari        | Section 4.2                                                                                                                                                                                                                                                                                                                                                                                          | Test first; handle `webglcontextlost` and restore the view                                                                                                         |
| Agents follow outdated Cloudflare examples | Section 2.3                                                                                                                                                                                                                                                                                                                                                                                          | Commit exact versions and state in `AGENTS.md`: no adapter, no Cloudflare Vite plugin                                                                              |
| Progress lost on Safari                    | Section 5                                                                                                                                                                                                                                                                                                                                                                                            | Export, import and clear wording                                                                                                                                   |
| Phones run out of memory                   | Not measured                                                                                                                                                                                                                                                                                                                                                                                         | Load by region, dispose of hidden regions, set a budget per region                                                                                                 |

## 9. What would change the recommendation

- **Canvas test fails on iOS Safari:** use React Router 8, or TanStack Start once plugin v2 support is confirmed. Content files, viewer component and R2 setup carry over.
- **The product becomes mostly app and few text pages:** the same switch makes sense, because one React tree is simpler.
- **Russian access is blocked and matters:** keep Astro, but host or mirror the static files elsewhere.
- **The full model set is small and rarely changes:** drop R2 and serve models as static assets.
- **Pages need per-request rendering:** add the Astro adapter, and move to `cloudflare.config.ts` and `cf` at that point.

## 10. Minimal sample configuration

An equivalent of this file passed `wrangler deploy --dry-run` with Wrangler 4.95.0. `wrangler preview` was not run. Replace the domain.

```jsonc
// wrangler.jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "muscles",
  "compatibility_date": "2026-12-20",
  "routes": [{ "pattern": "muscles.example.org", "custom_domain": true }],
  "assets": {
    "directory": "./dist",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "404-page"
  },
  // Required by `wrangler preview`; may be empty.
  "previews": {}
}
```

```txt
# public/_headers
/_astro/*
  Cache-Control: public, max-age=31556952, immutable
```

Later, for the sync API, add the following (not dry-run tested). Only `/api/*` then runs Worker code and counts towards the request limits.

```jsonc
{
  "main": "./worker/index.ts",
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "404-page",
    "run_worker_first": ["/api/*"]
  },
  "observability": { "enabled": true },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "muscles",
      "database_id": "<PRODUCTION_ID>",
      "migrations_dir": "migrations"
    }
  ],
  // Previews do not inherit production bindings; use a separate database.
  "previews": {
    "d1_databases": [
      {
        "binding": "DB",
        "database_name": "muscles-preview",
        "database_id": "<PREVIEW_ID>"
      }
    ]
  }
}
```

### Starting stack

Astro 7, React 19, three.js with React Three Fiber 9, TypeScript in strict mode, pnpm, Biome, Vitest, Playwright, and Wrangler 4.135 or later. Pin exact versions rather than `latest`. **Unverified:** that the newest major versions of all these tools work together; check this when scaffolding.

### First tasks

1. Deploy a two-page, two-language Astro site with a persistent canvas. Navigate 20 times on iPhone, iPad and Android, and watch for context loss.
2. Open that site, with a 10 MB model on R2, from several Russian networks.
3. Measure one region's GLB: raw, Meshopt, and Meshopt plus Brotli.
4. Run one Playwright WebGL test on a GitHub runner.
