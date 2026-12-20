# Releases and previews (issue 8)

Every commit on `main` goes live by itself. Every pull request from a branch of this repository gets a Preview link. Pull requests from forks are not settled (below). Reasons are in [decision 0006](../decisions/0006-releases-and-previews.md), where each fact has its Cloudflare page.

## How it works

| Step | Who does it | Where |
| --- | --- | --- |
| Open a pull request | Author | GitHub |
| `pnpm verify` runs | GitHub Actions | GitHub |
| Preview build: `pnpm run build`, then `npx wrangler preview` | Cloudflare Workers Builds, on every push to a branch of this repository that is not `main` | Cloudflare |
| Comment with status and Preview URL, updated by later pushes | Cloudflare | The pull request |
| Merge | A person, when `verify` has passed | GitHub |
| Production build: `pnpm run build`, then `npx wrangler deploy` | Cloudflare, on every commit on `main` | Cloudflare |

Production address: https://muscles.mdvoy.org, and the same site on https://muscles.slim-r35.workers.dev. `wrangler.jsonc` states `workers_dev` and `preview_urls` as `true`.

## Settings outside Git

- Cloudflare: repository connected, production branch `main`, build command `pnpm run build`, deploy command `npx wrangler deploy`, "Enable Preview Builds" on with the Preview command `npx wrangler preview`.
- Cloudflare: the custom domain `muscles.mdvoy.org`, added to the Worker on 2026-12-20. It is not in `wrangler.jsonc`, so a release needs no rights on the DNS zone.
- GitHub: the ruleset "Protect main", on since 2026-12-20, requires a pull request and the check `verify`, with the branch up to date before merging. Nobody can bypass it.
- Cloudflare Access: the whole site, previews included, is behind a sign-in until the launch.
- GitHub: the app "Cloudflare Workers and Pages" needs access to this repository. Without it, pushes start no build, even when every setting in Cloudflare is right.

## The rule on `main` is the protection

Cloudflare builds every commit on `main` and does not wait for our tests. Without the GitHub rule an untested push would be live in minutes. So the rule is not optional, and nobody pushes to `main` directly.

## When something goes wrong

- **The build command fails** (`pnpm run build`). Nothing is deployed and the live version stays. Read the build log: in the Worker open Deployments, select View Build History at the bottom, then the build ([Troubleshooting](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/)).
- **The deploy command fails** (`npx wrangler deploy`). The new version may already be live: Wrangler first creates a deployment at 100% of the traffic and then sets the `workers.dev` address and other triggers, and a failure in the second part is reported as a failed build (read in the installed Wrangler 4.176.0; see decision 0006). Do not assume the old version is live. Steps: open Deployments in the Worker, read which version is active and its share of the traffic, compare it with the last good version, and only then roll back or fix forward.
- **A bad change is live.** Roll back to the previous version, then fix on a branch. In the dashboard: Workers & Pages, the Worker, Deployments, the three dots at the older version, Rollback. With Wrangler: `npx wrangler rollback`. A rollback makes a new deployment of the older version at 100% of traffic. Only the 100 latest versions can be chosen. Pages already open may still ask for the newer version's files ([Rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)). Our 3D file names carry a hash, so an older version still has the files it needs, but a page that stayed open across the change may ask for a file the older version lacks.
- **A rollback does not undo `main`.** The next commit on `main` releases again, so revert the change in Git as well.
- **A pull request from a fork.** Not settled: no opened page says whether it gets a build, a Preview or a comment. Read the code before anything else, and do not rely on a Preview for it.

## Why R2 waits

The 3D files are far below the limit of 25 MiB per file, so they are served with the site and cached by `public/_headers`. R2 would add a bucket and a binding for no gain now. It comes back when the files grow or should stay out of Git.

## Caching

`public/_headers` gives `/_astro/*` and `/models/*.glb` `Cache-Control: public, max-age=31556952, immutable`. Both carry a hash of their content in the name. `/models/manifest.json` has no hash, so it has no such rule and keeps Cloudflare's default `public, max-age=0, must-revalidate`, which makes the browser ask again each time.

## Tests

`tests/caching.spec.ts`. These always run, with data in memory or in Playwright's output folder, so no test file can reach `dist` or a release:

- `public/_headers` is read and checked for a hashed model name, for `/_astro/` files, and for the manifest (no rule that caches it). A copy without the model rule, a copy with a shorter lifetime and a copy with a manifest rule are each shown to fail.
- A model file name must end in the first 12 hex digits of the SHA-256 of its content. A name without a hash, a wrong hash and changed content are each shown to fail.
- Every `.glb` in `public/models` and `dist/models`, subfolders included, goes through the same check, so an unhashed file added there fails.
- A built script or style file served by `wrangler dev` has the immutable header.

Only one check needs the real 3D files, and it skips until they arrive with issue 6: each served `.glb` is immutable, and the manifest answers with `max-age=0` or `no-cache`. It passed once with the four files and the manifest of branch `issue-6-arm-export` copied into the project, which were removed afterwards.
