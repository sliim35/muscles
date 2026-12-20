# 0006. Releases and previews: Cloudflare Workers Builds

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [spec](../specs/8-deploy.md), [hosting decision](0002-framework-and-hosting.md)

## Decision

- **Cloudflare Workers Builds builds and releases the site.** The repository is connected in the Cloudflare dashboard. The build command is `pnpm run build`, the deploy command `npx wrangler deploy`, the production branch `main`. No Cloudflare token is stored in GitHub. This replaces the earlier plan of deploy jobs in GitHub Actions.
- **Every commit on `main` goes live by itself.** Cloudflare: "commits made on the production branch produce a production build" ([build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)). The owner does not start a release by hand.
- **Every push to another branch of this repository gets a Preview** with `npx wrangler preview`, and for a pull request from such a branch Cloudflare posts a comment with the status and the Preview URL ([Previews](https://developers.cloudflare.com/workers/previews/), [GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/#pull-request-comment)). This needs "Enable Preview Builds" in Settings > Build > Branch control, which the owner sets in the dashboard.
- **GitHub Actions keeps running `pnpm verify`.** It is the only place our tests run before a release.
- **Cloudflare does not wait for our tests.** Its build runs the build command and the deploy command and nothing else of ours. What keeps an untested change offline is a rule on `main` in GitHub: a pull request is required, the check `verify` must pass, and the branch must be up to date. That rule is the owner's setting, not a file in the repository. It is the control to check first if a broken change ever goes live.
- **The 3D files are served with the site, not from R2.** They are far below the limit of 25 MiB per file ([limits](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)), their names carry a hash, and `public/_headers` caches them for a year. R2 adds a bucket, a binding and a second place to version. It comes back when the files grow or should stay out of Git.
- **`workers_dev` and `preview_urls` are stated in `wrangler.jsonc`**, both `true`, so the build prints no warning and the Preview command keeps its `workers.dev` address.

## What was opened

| Fact | Page |
| --- | --- |
| `preview_urls` is the one setting for `workers.dev` Preview URLs. If omitted, Wrangler keeps an existing setting, and with none its first value follows `workers_dev` | [Custom domains for Previews](https://developers.cloudflare.com/workers/previews/custom-domains/) |
| The same field name also controls Version URLs (the older feature). "The Wrangler configuration field is still named `preview_urls`" | [Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/) |
| Without any enabled host a Preview has no URL, and the pull request comment says "No Preview URL" | Custom domains for Previews |
| Previews are not Worker versions, active deployments or gradual deployments | [Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) |
| Production builds create a version, and "if the build is configured to deploy" it becomes the active deployment | Builds |
| Preview URLs are public by default. Cloudflare Access can require sign-in | [Previews](https://developers.cloudflare.com/workers/previews/) |
| Build timeout is 20 minutes | [Limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/) |
| A rollback makes a new deployment of an older version at 100% of traffic. Only the 100 latest versions can be chosen, and versions older than 30 days can be deleted | [Rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) |

## Not settled

- **Pull requests from forks.** None of the pages above says whether a fork's push or pull request gets a build, a Preview or a comment. We have not tested it. Until it is known, assume a fork does not get a Preview and review its code by reading it. This repository is public, so the question is real.
- **What a failed build does to the live version depends on which command failed.** The configuration page lists the build command and the deploy command as two steps ([configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)). No opened page says what happens to the live version in each case, so the rest comes from the installed Wrangler 4.176.0 (`node_modules/wrangler/wrangler-dist/cli.js`), which we read:
  - **The build command fails** (`pnpm run build`: the check of the muscle data, then the Astro build; types are checked only in `pnpm verify`). Nothing is deployed and the live version stays.
  - **The deploy command fails.** It may fail before or after the new version goes live. Wrangler uploads the version and creates a deployment with 100% of the traffic (around lines 71661 to 71665), and only afterwards sets the `workers.dev` address and the other triggers (around lines 71844 and 62036 to 62052). A failure in that later part leaves the new version live while the build is marked failed. So a failed deploy command does not prove that the old version is still live. Open Deployments, read which version is active and what share of the traffic it has, and only then decide on a rollback.
- **Whether a merge into `main` goes live by itself.** The settings in Cloudflare were read on 2026-12-20 and are right, but the only release so far was started by hand. The first merge settles this.

## Settled from the owner's settings

- **A push to a pull request starts a preview.** On 2026-12-20 the first one ran for pull request 45: Cloudflare posted the comment with the link, and its check on GitHub passed. Before that, pushes started nothing until the GitHub app "Cloudflare Workers and Pages" had access to this repository.
- **Previews are behind the same sign-in as the site.** The Access rule was read on 2026-12-20. It protects this Worker with the scope "production and preview deployments for one Worker" ([Access for Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)). The launch (issue 29) has to change it.

## Consequences

- Settings in the dashboard (build commands, branch control, Access) and the rule on `main` in GitHub are part of the system and are not in Git. The spec lists them.
- Version URLs and Previews both use `preview_urls`, so the value `false` would turn off both. Keep it `true`.
