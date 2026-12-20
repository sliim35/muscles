# Releases and previews (issue 8)

Every commit on `main` goes live by itself. Every pull request gets a Preview link. Reasons are in [decision 0006](../decisions/0006-releases-and-previews.md), where each fact has its Cloudflare page.

## How it works

| Step | Who does it | Where |
| --- | --- | --- |
| Open a pull request | Author | GitHub |
| `pnpm verify` runs | GitHub Actions | GitHub |
| Preview build: `pnpm run build`, then `npx wrangler preview` | Cloudflare Workers Builds, on every push to a branch that is not `main` | Cloudflare |
| Comment with status and Preview URL, updated by later pushes | Cloudflare | The pull request |
| Merge | A person, when `verify` has passed | GitHub |
| Production build: `pnpm run build`, then `npx wrangler deploy` | Cloudflare, on every commit on `main` | Cloudflare |

Production address: https://muscles.slim-r35.workers.dev. `wrangler.jsonc` states `workers_dev` and `preview_urls` as `true`. The custom domain comes with the launch (issue 29).

## Settings outside Git

- Cloudflare: repository connected, production branch `main`, build command `pnpm run build`, deploy command `npx wrangler deploy`, "Enable Preview Builds" on with the Preview command `npx wrangler preview`.
- GitHub: a rule for `main` that requires a pull request and the check `verify`, with the branch up to date before merging.
- Cloudflare Access: the whole site is behind a sign-in until the launch.

## The rule on `main` is the protection

Cloudflare builds every commit on `main` and does not wait for our tests. Without the GitHub rule an untested push would be live in minutes. So the rule is not optional, and nobody pushes to `main` directly.

## When something goes wrong

- **A build fails.** Not settled by the pages we opened. We expect the live version to stay, because the deploy command does not run, and the owner can confirm it in the Deployments list. Read the build log in the Worker's Builds tab.
- **A bad change is live.** Roll back to the previous version, then fix on a branch. In the dashboard: Workers & Pages, the Worker, Deployments, the three dots at the older version, Rollback. With Wrangler: `npx wrangler rollback`. A rollback makes a new deployment of the older version at 100% of traffic. Only the 100 latest versions can be chosen. Pages already open may still ask for the newer version's files ([Rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)). Our 3D file names carry a hash, so an older version still has the files it needs, but a page that stayed open across the change may ask for a file the older version lacks.
- **A rollback does not undo `main`.** The next commit on `main` releases again, so revert the change in Git as well.
- **A pull request from a fork.** Not settled: no opened page says whether it gets a build, a Preview or a comment. Read the code before anything else, and do not rely on a Preview for it.

## Why R2 waits

The 3D files are far below the limit of 25 MiB per file, so they are served with the site and cached by `public/_headers`. R2 would add a bucket and a binding for no gain now. It comes back when the files grow or should stay out of Git.

## Caching

`public/_headers` gives `/_astro/*` and `/models/*.glb` `Cache-Control: public, max-age=31556952, immutable`. Both carry a hash of their content in the name. `/models/manifest.json` has no hash, so it has no such rule and is revalidated.

## Tests

`tests/caching.spec.ts` runs against `wrangler dev`, which applies `_headers` as the deployed site does. It checks a built script or style file, and checks that every hashed `.glb` is immutable and the manifest is not. The second test skips until the 3D files arrive with issue 6; with the files copied into `dist/models` it passed.
