# Third-party skills

Copied at a fixed commit and reviewed on 2026-12-20. Nothing here updates itself. To update, clone the new commit into an empty folder, read the difference, and change the SHA below. Each skill folder keeps its licence text in `LICENSE`.

Why these were chosen: `docs/research/04-agent-skills-and-harnesses.md`.

| Skill | Source | Commit | Licence | Reviewed |
| --- | --- | --- | --- | --- |
| `impeccable` | https://github.com/pbakaus/impeccable (`.agents/skills/impeccable`) | `ba1ff6f68a9f5ac8b0ef3275214765a0ec41a83f` | Apache-2.0 (also `NOTICE.md`) | 2026-12-20 |
| `verification-before-completion` | https://github.com/obra/superpowers (`skills/`) | `522986dabe61efd8bee711a6ffe30df679cf6195` | MIT | 2026-12-20 |
| `systematic-debugging` | https://github.com/obra/superpowers (`skills/`) | `522986dabe61efd8bee711a6ffe30df679cf6195` | MIT | 2026-12-20 |
| `workers-best-practices` | https://github.com/cloudflare/skills (`skills/`) | `632f781b4a1f889050af7dbf70e83375135ba1ad` | Apache-2.0 | 2026-12-20 |
| `wrangler` | https://github.com/cloudflare/skills (`skills/`) | `632f781b4a1f889050af7dbf70e83375135ba1ad` | Apache-2.0 | 2026-12-20 |
| `threejs-react-three-fiber` | https://github.com/CloudAI-X/threejs-skills (`skills/`) | `0e181866f095b5f06d005133876e926515390d95` | MIT | 2026-12-20 |
| `threejs-asset-pipeline` | same | `0e181866f095b5f06d005133876e926515390d95` | MIT | 2026-12-20 |
| `threejs-interaction` | same | `0e181866f095b5f06d005133876e926515390d95` | MIT | 2026-12-20 |
| `threejs-performance` | same | `0e181866f095b5f06d005133876e926515390d95` | MIT | 2026-12-20 |

## What each can execute or download

- **impeccable**: the most capable of the set.
  - `scripts/impeccable` (and `impeccable.cmd` for Windows) is a shell launcher that the skill tells the agent to run (`context`, `detect`, `shot`). It runs a compiled engine, version 0.1.51. **No binary is in this repository.** If none is found locally, the launcher downloads it with `curl` or `wget` from `https://github.com/pbakaus/impeccable/releases/download` into `~/.impeccable` and checks it against the SHA-256 digests in `scripts/engine-checksums.txt`. We have not run it and have not read the engine's source. Set `IMPECCABLE_NO_UPDATE_CHECK=1` and `DO_NOT_TRACK=1` (see research 04).
  - The launcher edits `~/.codex/hooks.json` only for `hooks uninstall-codex`. When run as a local Codex plugin, its ordinary `context` command also reads that file and `.codex/hooks.json` in the project. Any run may read the cached engine in `~/.impeccable/` and write a verification stamp beside it, and `hooks decline-codex-offer` saves the choice there. As a Codex plugin it also prints an offer to install design hooks with `npx -y ... hooks install-codex`. **Decline it**: this project runs without hooks. The hook templates are only described in `reference/hooks.md`; no hook or settings file is installed.
  - `scripts/live-browser*.js` (570 KB, readable, not minified) are injected into a page in live-variant mode. Their network calls go to `http://localhost:<port>` and to page resources. `scripts/modern-screenshot.umd.js` is a minified copy of the third-party `modern-screenshot` library, so it was checked only for network and shell calls, not read line by line.
  - `scripts/data/font-index.json` (1.1 MB) is data. `agents/*.toml` are Codex subagent definitions, which Codex reads from the skill folder.
- **verification-before-completion**: text only.
- **systematic-debugging**: text, plus `find-polluter.sh`, which runs `npm test` on each test file in turn, and an example `condition-based-waiting-example.ts`. Neither is run unless asked.
- **workers-best-practices**, **wrangler**: text only. Both include `references/skill-feedback.md`, which tells the agent it may open a public GitHub issue on `cloudflare/skills` with `gh issue create`, only after the user approves the exact text. `wrangler` guidance tells the agent to run Wrangler commands, including deploys and rollbacks, through the project's scripts.
- **threejs-\***: text only. `threejs-asset-pipeline` tells the agent to run `npx @gltf-transform/cli ...` and `npx gltfjsx`, which download packages from npm when used.

## Changes we made

- **systematic-debugging/SKILL.md**, step 1 of "Fix the root cause": the line `Use the superpowers:test-driven-development skill for writing proper failing tests` now reads `Write the failing test in the style of the existing tests in the project`, because we do not have that skill. The `superpowers:` prefix was removed from the reference to `verification-before-completion`, which we do have.
- **impeccable**: `NOTICE.md` copied from the repository root beside `LICENSE`. `LICENSE-modern-screenshot.txt` added, because upstream bundles [modern-screenshot](https://github.com/qq15725/modern-screenshot) (MIT) in `scripts/modern-screenshot.umd.js` without its notice. Upstream does not state which version it bundled.
- The licence text was added beside each skill (`LICENSE`). Nothing else was modified.
