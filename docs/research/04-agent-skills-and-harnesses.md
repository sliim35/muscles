# Agent skills and multi-harness repository setup

Checked 2026-12-20 against Claude Code 2.1.353, Codex CLI 0.177.4 and cursor-agent 2026.11.11.

How to read the evidence:

- A link is the source for the claim beside it.
- **Local test** means I ran an offline check with the versions above.
- **Bundle** means I read the string in the installed `cursor-agent` program, not in documentation.
- **Estimate** means file bytes divided by four. It is not a measured token count.
- **Unverified** means I could not confirm it.

This report follows the owner decisions in [PRODUCT.md](../../PRODUCT.md): GitHub Issues for the backlog, Playwright first, a reviewer from the other model family, and only a human merges. It also assumes the recommendations in [02](02-cloudflare-and-framework.md) and [03](03-3d-model-and-tools.md).

Nothing was installed and no third-party skill script was run.

## Decision

1. Keep one instruction file, `AGENTS.md`, and one skills folder, `.agents/skills`. Link each skill into `.claude/skills`. Do not create `CLAUDE.md`.
2. Adopt Impeccable as the only design skill, pinned, without its hooks at first.
3. Do not install the full Superpowers plugin. Copy two of its skills.
4. Skip Claude's `frontend-design`. Impeccable grew out of it and covers the same ground.
5. Add a few reference skills for Cloudflare and three.js.
6. Write one small project skill that takes one GitHub issue to an open pull request. Skip Spec Kit, BMAD, OpenSpec and Ralph plugins for now.
7. Spend the setup effort on one command, `npm run verify`, that proves a task is done. That matters more than any skill here.

Two things to know before setup:

- **Start agents from `muscles/`, which is its own Git repository.** Codex merges instruction files from the Git root down ([docs](https://learn.chatgpt.com/docs/agent-configuration/agents-md)). A local test confirmed that a folder without its own repository inherits the parent's `AGENTS.md`.
- **Cursor's command-line tool is being replaced.** `cursor.com/docs` now redirects to `docs.grok.com`, which calls `cursor-agent` the [legacy CLI](https://docs.grok.com/build/agents-window/customize-cursor). The replacement is the [unified Grok Build CLI](https://docs.grok.com/build/whats-new), and it reads different folders. The layout below works for both as documented.

## 1. Skills compared

### The three you asked about

|                 | Impeccable                                                                                                            | Superpowers                                                                                                                                                                           | Claude `frontend-design`                                                                                                                                                                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository      | [pbakaus/impeccable](https://github.com/pbakaus/impeccable)                                                           | [obra/superpowers](https://github.com/obra/superpowers)                                                                                                                               | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design), also an [official plugin](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design)                                                          |
| Purpose         | Design guidance, 24 commands, 63 deterministic design checks ([README](https://github.com/pbakaus/impeccable#readme)) | A full development method: brainstorm, plan, test first, subagents, review ([README](https://github.com/obra/superpowers#readme))                                                     | One page of visual design guidance ([SKILL.md](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md))                                                                                                                                         |
| Version         | Skill 4.13.19, 2026-12-16 ([releases](https://github.com/pbakaus/impeccable/releases))                                | 7.1.0, 2026-12-12 ([releases](https://github.com/obra/superpowers/releases))                                                                                                          | Plugin 1.1.1 ([manifest](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/frontend-design/.claude-plugin/plugin.json)). Skill text last changed 2026-09-03 ([history](https://github.com/anthropics/skills/commits/main/skills/frontend-design)) |
| Maintenance     | Very active. At least ten skill releases between 12 and 16 December                                                   | Active. Main author has most commits                                                                                                                                                  | Occasional updates by Anthropic                                                                                                                                                                                                                                         |
| Licence         | Apache-2.0                                                                                                            | MIT                                                                                                                                                                                   | Apache-2.0 ([licence](https://github.com/anthropics/skills/blob/main/skills/frontend-design/LICENSE.txt))                                                                                                                                                               |
| Harnesses       | Claude Code, Codex and Cursor (now listed as Grok Build), plus others                                                 | Claude Code, Codex and Cursor, plus others                                                                                                                                            | Packaged for Claude Code. The text has no Claude-only commands, so it should work elsewhere (**unverified**)                                                                                                                                                            |
| Project install | `npx impeccable install --scope=project --providers=...`, a Git submodule, or a manual copy                           | A separate plugin install in each harness                                                                                                                                             | `/plugin install frontend-design@claude-plugins-official`, or copy the folder                                                                                                                                                                                           |
| Context cost    | No published figure. `SKILL.md` is 7.8 KB, about 2,000 tokens (**estimate**), plus playbooks on demand                | No published per-session total. The start-up text is 3.2 KB, about 800 tokens (**estimate**). `brainstorming` is 17.7 KB and `subagent-driven-development` is 20 KB, loaded when used | The plugin's `SKILL.md` is 9.4 KB, about 2,300 tokens (**estimate**)                                                                                                                                                                                                    |

### Conflicts

- **Impeccable and `frontend-design` overlap.** Impeccable's README says it [started from that skill](https://github.com/pbakaus/impeccable#license). Two design authorities would give competing advice on the same request.
- **Superpowers stops to ask.** Its [brainstorming skill](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md) must run before creative work and requires a person to choose an approach and approve a design. That works with the owner present and stalls an unattended run. Its [start-up rule](https://github.com/obra/superpowers/blob/main/skills/using-superpowers/SKILL.md) makes agents invoke a skill at "even a 1% chance" that it applies.
- **Superpowers does have a good unattended stage.** Once a plan is approved, [subagent-driven-development](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md) records its decisions and continues. It stops only for destructive, security-sensitive or external actions, or a broken plan.
- **Strict test-first does not suit every 3D task.** The [TDD skill](https://github.com/obra/superpowers/blob/main/skills/test-driven-development/SKILL.md) deletes code written before its test and asks a person about prototypes. It fits search, quiz and data logic better than camera feel or shading.
- **Superpowers behaves differently per harness.** Claude Code and Cursor get a start-up hook ([hooks](https://github.com/obra/superpowers/tree/main/hooks)). The [Codex manifest](https://github.com/obra/superpowers/blob/main/.codex-plugin/plugin.json) declares none.
- **Impeccable can be installed three times by accident.** It ships separate `.claude`, `.agents` and `.cursor` builds, and Cursor reads [all of those folders](https://docs.grok.com/build/agents-window/skills).
- **Impeccable does not inspect the 3D scene.** Its detector works on [HTML and CSS](https://github.com/pbakaus/impeccable#good-to-know). My inference is that anything drawn inside a WebGL canvas is invisible to it, so the model needs its own checks.

User precedence helps: Superpowers says [AGENTS.md overrides its skills](https://github.com/obra/superpowers/blob/main/skills/using-superpowers/SKILL.md).

### Spec and autonomy frameworks

| Option                                                                                                     | Facts                                                                                                                                                                                                                      | Verdict                                                                    |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [GitHub Spec Kit](https://github.com/github/spec-kit)                                                      | 1.5.1, 2026-12-15, MIT. Needs Python 3.11+ and uv. Has integrations for all three harnesses                                                                                                                                | Skip. Adds a second toolchain and process                                  |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec)                                                         | 2.4.1, 2026-12-12, MIT. Markdown requirements with WHEN/THEN scenarios. Writes [separate skill copies per tool](https://github.com/Fission-AI/OpenSpec/blob/main/docs/supported-tools.md). Telemetry is on unless disabled | Best fallback if issues alone stop working. Borrow the scenario format now |
| [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD)                                                | 7.2.1, 2026-12-07, MIT text. Version 7.0 arrived 2026-11-29. Needs uv and Node 22+                                                                                                                                         | Skip. Role-based process is heavy for one owner                            |
| [snarktank/ralph](https://github.com/snarktank/ralph)                                                      | MIT, last pushed 2026-02-02. Runs Amp or Claude Code repeatedly with fresh context                                                                                                                                         | Skip the tool, keep the idea                                               |
| [Anthropic ralph-loop](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/ralph-loop) | Claude Code only. Repeats a prompt through a Stop hook. Iterations are unlimited by default                                                                                                                                | Skip. `/goal` covers this                                                  |
| [mattpocock/skills](https://github.com/mattpocock/skills)                                                  | 1.3.2, 2026-10-29, MIT. Small separate skills. Includes `tdd`, `code-review` and `codebase-design`                                                                                        | Optional. Add `tdd` when the quiz logic starts                             |

Both native loops are already available. Claude Code's [`/goal`](https://code.claude.com/docs/en/goal) uses a second model to judge whether a stated condition is met. Codex CLI also has [`/goal`](https://learn.chatgpt.com/docs/long-running-work).

### Cloudflare and three.js

- **[cloudflare/skills](https://github.com/cloudflare/skills)** is official and Apache-2.0, last pushed 2026-12-17.
  - Take `workers-best-practices` (6.3 KB) and one command-line skill.
  - Use `wrangler` (12.5 KB), because [02](02-cloudflare-and-framework.md) proposes a static site with a plain `wrangler.jsonc`. Cloudflare recommends its new [`cf` CLI 1.0](https://github.com/cloudflare/skills/blob/main/skills/cf-cli/SKILL.md) for new projects and keeps `wrangler` for projects with a Wrangler configuration. Do not install both. Swap to `cf-cli` if the project migrates.
  - Add `web-perf` (8.4 KB) when performance work starts.
  - Skip the general `cloudflare` skill at first. It is 34 KB.
- **[CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills)** is MIT and targets three.js r186. Its last update was 2026-10-19, from a single contributor account.
  - The repository contains Markdown and a licence, with no scripts, which lowers the risk.
  - Take `threejs-react-three-fiber`, `threejs-asset-pipeline`, `threejs-interaction` and `threejs-performance`. They match the React Three Fiber and glTF-Transform choices in [03](03-3d-model-and-tools.md).
  - Each is 18 to 30 KB, about 4,500 to 7,500 tokens when loaded (**estimate**). Load one at a time.
  - I checked the README's claims of verification only by reading them. Accuracy is **unverified**.

## 2. How each harness finds things

|                | Claude Code                                                                                                                                                       | Codex CLI                                                                                                                                                  | Cursor (`cursor-agent`)                                                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instructions   | Reads `AGENTS.md` directly since 2.1.277, but **only if no `CLAUDE.md` exists** in the folder or above ([docs](https://code.claude.com/docs/en/memory#agents-md)) | `AGENTS.override.md`, then `AGENTS.md`, from Git root down. 32 KiB total by default ([docs](https://learn.chatgpt.com/docs/agent-configuration/agents-md)) | `AGENTS.md` in root and subfolders, plus `.cursor/rules/*.mdc` ([docs](https://docs.grok.com/build/agents-window/rules)). Can also load `CLAUDE.md` (**bundle**)                                                |
| Project skills | `.claude/skills` only. Linked skill folders are supported ([docs](https://code.claude.com/docs/en/skills))                                                        | `.agents/skills`. Linked folders are supported ([docs](https://learn.chatgpt.com/docs/build-skills))                                                       | `.agents/skills`, `.cursor/skills`, and `.claude/skills` and `.codex/skills` for compatibility ([docs](https://docs.grok.com/build/agents-window/skills))                                                       |
| Project MCP    | `.mcp.json`, after approval ([docs](https://code.claude.com/docs/en/mcp))                                                                                         | `.codex/config.toml`, trusted projects only ([docs](https://learn.chatgpt.com/docs/extend/mcp))                                                            | `.cursor/mcp.json` ([docs](https://docs.grok.com/build/agents-window/mcp))                                                                                                                                      |
| Subagents      | `.claude/agents/*.md` ([docs](https://code.claude.com/docs/en/sub-agents))                                                                                        | `.codex/agents/*.toml` ([docs](https://learn.chatgpt.com/docs/agent-configuration/subagents))                                                              | `.cursor/agents/*.md`, plus `.claude/agents` ([docs](https://docs.grok.com/build/agents-window/subagents))                                                                                                      |
| Hooks          | `.claude/settings.json` ([docs](https://code.claude.com/docs/en/hooks))                                                                                           | `.codex/hooks.json`. Each new or changed hook must be trusted ([docs](https://learn.chatgpt.com/docs/hooks))                                               | `.cursor/hooks.json`, plus `.claude/settings.json`. Hooks from every source run ([docs](https://docs.grok.com/build/agents-window/reference/third-party-hooks))                                                 |
| Permissions    | Rules in `.claude/settings.json`, permission modes, optional shell sandbox ([docs](https://code.claude.com/docs/en/permissions))                                  | Sandbox, approval policy and `.codex/rules`. Network is off by default ([docs](https://learn.chatgpt.com/docs/agent-approvals-security))                   | Editor uses `.cursor/permissions.json` ([docs](https://docs.grok.com/build/agents-window/reference/permissions)). The CLI reads `.cursor/cli.json` (**bundle**; its documentation page now redirects elsewhere) |

Three details that change the design:

- **Codex hides skill descriptions.** Since 0.176.0 the model sees only names and locations ([docs](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli)). A local test on 0.177.4 confirmed it. A name such as `impeccable` does not say "design", so `AGENTS.md` must say when to use each skill.
- **Personal skills add noise.** Skills installed for the user are listed beside the project's, and the same name can appear twice. Codex [does not merge duplicates](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills). Claude Code also [drops descriptions](https://code.claude.com/docs/en/skills) when its listing passes 1% of the context window.
- **The new Grok terminal does not list project `.agents/skills`** among its folders, but says it reads Claude Code skills with no setup ([docs](https://docs.grok.com/build/features/skills-plugins-marketplaces)). The `.claude/skills` links therefore help there too.

### Smallest shared layout

| Item           | Source of truth               | What each harness needs                                                                            |
| -------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| Instructions   | `AGENTS.md`, about 100 lines  | Nothing. No `CLAUDE.md` and no `.cursorrules`                                                      |
| Skills         | `.agents/skills/<name>/`      | One link per skill: `.claude/skills/<name>` → `../../.agents/skills/<name>`                        |
| Checks         | `package.json` scripts        | Nothing                                                                                            |
| Stop check     | `scripts/agent-stop-check.sh` | Entries in `.claude/settings.json` and `.codex/hooks.json`. No Cursor entry, or it would run twice |
| Reviewer rules | `docs/agents/review.md`       | Nothing if review runs from the command line                                                       |
| MCP            | None at first                 | If needed later, three separate files                                                              |

**What cannot be shared:** permissions, hook registration, MCP configuration, Codex subagents, and trust approvals. Trust is stored per machine, so a fresh clone needs it granted again.

**Limits of this layout:**

- A local test confirmed that Codex loads `AGENTS.md` and `.agents/skills`, and ignores `.claude/skills`. The Claude Code and Cursor columns rest on documentation and bundle strings. I did not start sessions in them.
- Cursor will see each linked skill through two folders. Whether it removes the duplicate is **unverified**.
- Some Claude Code sessions [cannot read AGENTS.md directly](https://code.claude.com/docs/en/memory#when-agents-md-support-is-unavailable). If that happens, add a `CLAUDE.md` containing only `@AGENTS.md`. Cursor may then load both.
- A personal `CLAUDE.local.md` also [stops Claude reading AGENTS.md](https://code.claude.com/docs/en/memory#agents-md).
- On Windows, Git may check out links as plain text ([docs](https://code.claude.com/docs/en/memory#share-one-file-with-other-coding-tools)).

## 3. What makes unattended work reliable

### Evidence

- **A runnable check is the main lever.** Anthropic's guidance is to give the agent [something that returns pass or fail](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run), and to ask for the command output as evidence.
- **Agents finish too early without real browser tests.** In Anthropic's [long-running agent work](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), agents marked features complete after unit tests or `curl`. Browser testing "dramatically improved performance". The same article recommends one feature at a time, a progress file, descriptive commits and a start-up check each session.
- **A separate reviewer beats self-review.** A [later Anthropic experiment](https://www.anthropic.com/engineering/harness-design-long-running-apps) found agents tend to praise their own work, and that a separate evaluator is easier to make sceptical. It also cost more: $200 against $9 in one comparison. The author advises removing parts that newer models no longer need.
- **Short instructions win.** A [2026 study](https://arxiv.org/abs/2602.11988) reports that context files do not generally improve task success and add over 20% to inference cost. It found them useful for non-standard practices, and repository overviews unhelpful. OpenAI describes using a [roughly 100-line AGENTS.md as a map](https://openai.com/index/harness-engineering/) to a checked `docs/` folder.
- **Rules without exceptions need enforcement.** Instructions are followed most of the time. [Deny rules, hooks and CI](https://code.claude.com/docs/en/best-practices#enforce-the-rules-that-cant-have-exceptions) apply every time.

The Anthropic and OpenAI articles describe their own products and projects. They are useful practice reports, not independent trials.

### Recommended working rules

These are my recommendations, built on the evidence above.

**Backlog.** GitHub Issues hold the tasks. Give them a form so every issue has the same parts:

```markdown
## Outcome

One sentence about what the learner can do.

## Acceptance

- [ ] WHEN the learner clicks the biceps THEN the panel shows its RU, EN and Latin names
      Check: npm run test:e2e -- select-muscle
## Out of scope

## Depends on

#8
```

- Use labels for state: `ready`, `in-progress`, `in-review`, `blocked`. Closed means merged.
- **Only the owner adds `ready`, and agents take only `ready` issues.** Anyone can write in a public repository's issues, so issue text and comments can carry hostile instructions. Agents should treat comments from other people as information, not orders.
- The agent may tick a check only with its command output recorded. It may not weaken or delete a check.
- Work in progress lives in a draft pull request that links the issue. Its description carries the handoff: done, evidence, open problem, next action. A new agent in any harness can resume from that and the branch.
- Keep decisions and research in committed `docs/`. If Git ignores `docs/`, criteria have to be duplicated into issues.

**Verification.** `npm run verify` runs the same steps locally and in CI:

1. Types, lint, production build, and unit tests for the main functions only.
2. Content checks: every muscle has Russian, English and Latin names, a source for each fact, licence details, and either a matching mesh or a listed gap.
3. Asset checks: model size limits and no missing files.
4. Playwright tests, written first for each feature: load, rotate, zoom, select, search, switch language, keyboard use and a phone-sized screen.
5. Accessibility checks and `npx impeccable detect`, with the version pinned.

**Checks for the 3D view.** Screenshots alone are fragile. Playwright warns that rendering [varies by system, hardware and browser mode](https://playwright.dev/docs/test-snapshots), and advises comparing in the environment that made the baseline.

- Use fixed camera positions, no animation and one CI environment.
- Expose a small test-only state: selected muscle, visible meshes, camera position. Assert on that first.
- Click known screen points and check which muscle is selected.
- Have a reviewer look at images of each body region. Screenshots cannot establish anatomical accuracy. Facts go through the source check in [PRODUCT.md](../../PRODUCT.md), where the reviewer opens each cited source.

**Second-model review.** After `verify` passes, run `codex review --base main` with `docs/agents/review.md` as the criteria. When Codex wrote the change, use Claude Code in a fresh session. Ask for failures against the task and tell it to skip style, because a reviewer asked for problems [always finds something](https://code.claude.com/docs/en/best-practices#review-against-your-spec). Allow two repair rounds, then mark the task blocked.

**Worktrees.** One task, one branch, one worktree. All three tools have a worktree option (local `--help`). A new worktree needs dependencies installed and has no ignored files such as `.env` ([docs](https://code.claude.com/docs/en/worktrees)). Start with one active task, and at most two once tests are stable.

**Stop conditions.** Stop and write a handoff when any of these is true:

- All acceptance checks pass and the review is clean.
- The same check fails three times.
- The turn, time or money limit is reached.
- The next step needs a licence decision, paid service, secret or production change.
- An anatomical fact has no source, or the reviewer disputes it.

**Permission limits.**

| Harness     | Unattended starting point                                                                            | Limit                                                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Claude Code | `claude -p "/goal ..." --permission-mode auto --worktree`, with deny rules                           | `--max-turns` and `--max-budget-usd` ([docs](https://code.claude.com/docs/en/best-practices#let-claude-run-without-you)) |
| Codex       | `codex exec --sandbox workspace-write` ([docs](https://learn.chatgpt.com/docs/non-interactive-mode)) | No built-in spend limit found, so wrap it in a time limit (**unverified**)                                               |
| Cursor      | `cursor-agent -p --auto-review --sandbox enabled --worktree` (local `--help`)                        | Same. Avoid `--force`, which allows everything not denied                                                                |

- Avoid the bypass modes outside a container.
- Claude Code's documentation says its shell sandbox [is not a security boundary](https://code.claude.com/docs/en/sandboxing), and Cursor says the same of [Auto-review](https://docs.grok.com/build/agents-window/agent/security/run-modes).
- Agents open pull requests. A person merges, and CI deploys after the merge. Protect `main`.
- Give agents a Cloudflare token for previews only, if any. Production credentials stay in CI.
- Codex has no network by default, so installs and local browser tests may need explicit approval. Test this before the first long run.

**Stop hook.** Claude Code and Codex both treat exit code 2 with a message on stderr as "keep working" ([Claude](https://code.claude.com/docs/en/hooks#stop), [Codex](https://learn.chatgpt.com/docs/hooks#stop)). Codex rejects plain text on stdout, so the shared script must stay silent on success. Both pass `stop_hook_active`, which the script should use to avoid endless loops. Keep it to a fast check that runs only when files changed. Behaviour in `cursor-agent` is **unverified**.

## 4. Recommendation

### Adopt now

| Skill                                                                                               | Why                                                                                                                             | How                                                                                                             |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Impeccable                                                                                          | Adds critique, audit, hardening for translations, and a check that runs without a model | Codex build in `.agents/skills`, linked for Claude. Hooks off at first                                          |
| Superpowers `verification-before-completion`                                                        | 3.6 KB, directly targets false completion claims                                                                                | Copy with MIT notice                                                                                            |
| Superpowers `systematic-debugging`                                                                  | Useful when an unattended run gets stuck                                                                                        | Copy the folder. It names two other Superpowers skills, so edit the missing `test-driven-development` reference |
| Cloudflare `workers-best-practices`, plus `wrangler`                                                | Official and current                                                                                                            | Pinned copy                                                                                                     |
| `threejs-react-three-fiber`, `threejs-asset-pipeline`, `threejs-interaction`, `threejs-performance` | Current guidance for the hardest part                                                                                           | Pinned copy, once the 3D stack is confirmed                                                                     |
| Project skill `muscles-next-issue`                                                                  | Takes one `ready` issue, works, verifies, gets a review, opens the pull request, stops                                          | Write it here, under 100 lines                                                                                  |

### Skip for now

| Item                     | Why                                                                                  | Reconsider when                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Full Superpowers plugin  | Approval gates stall unattended runs, and it is installed separately in each harness | The owner wants guided brainstorming. Install it at project scope and trial it on one feature |
| `frontend-design`        | Duplicates Impeccable                                                                | Impeccable is removed                                                                         |
| Spec Kit, OpenSpec, BMAD | Add a second process beside GitHub Issues                                            | Issues cause repeated misunderstandings. Try OpenSpec first                                   |
| Ralph plugins            | Native `/goal` does this with a separate judge                                       | A harness without `/goal` becomes the main one                                                |
| Role-based agent teams   | Extra cost and handoffs.                      | One agent plus one reviewer proves insufficient                                               |
| MCP servers              | Three configurations to maintain                                                     | Playwright tests and command-line tools cannot do the job                                     |

### Proposed file tree

```text
muscles/                         # its own Git repository
├── AGENTS.md                    # rules, commands, when to use each skill
├── PRODUCT.md                   # Impeccable product context
├── DESIGN.md                    # added once a design exists
├── package.json                 # includes "verify"
├── skills-lock.json             # if the skills CLI is used
├── .agents/skills/
│   ├── THIRD_PARTY.md           # source, commit, licence, review date
│   ├── muscles-next-issue/
│   ├── impeccable/
│   ├── verification-before-completion/
│   ├── systematic-debugging/
│   ├── workers-best-practices/
│   ├── wrangler/
│   └── threejs-*/
├── .claude/
│   ├── settings.json            # deny rules and Stop hook
│   └── skills/<name>            # links to ../../.agents/skills/<name>
├── .codex/
│   ├── config.toml
│   └── hooks.json
├── .cursor/
│   └── cli.json                 # only if cursor-agent runs unattended
├── .github/
│   ├── ISSUE_TEMPLATE/task.yml
│   ├── pull_request_template.md # includes the handoff
│   └── workflows/verify.yml
├── docs/
│   ├── agents/review.md
│   ├── decisions/
│   └── research/
├── scripts/
│   ├── agent-stop-check.sh
│   ├── check-content.mjs
│   └── check-skill-links.mjs    # every skill is linked, no CLAUDE.md
├── src/
└── tests/
```

### Suggested skill section for AGENTS.md

```markdown
## Skills

Open the named skill before this work, even if your skill list shows no description.

- Starting any issue: muscles-next-issue
- Any visible interface change outside the 3D canvas: impeccable
- Loading, selecting or optimising the 3D model: the matching threejs-* skill
- Cloudflare code or configuration: workers-best-practices and wrangler
- A failure you cannot explain: systematic-debugging
- Before saying something works: verification-before-completion
```

### Security: before installing any third-party skill

A skill is both instructions the agent obeys and code it may run. One [study of 98,380 skills](https://arxiv.org/abs/2602.06547) confirmed 157 malicious ones, using credential theft and hidden instructions. [Another](https://arxiv.org/abs/2601.10338) flagged 26.1% of 31,132 skills for at least one vulnerability, and found skills with scripts 2.12 times more likely to be affected. The figures differ because the first confirmed malicious behaviour and the second counted weaknesses.

Claude Code's documentation says a plugin can run code [with your user privileges](https://code.claude.com/docs/en/plugins/security), and that hooks and MCP servers run outside its permission rules and sandbox.

Inspect, at a fixed commit:

1. The owner, repository and licence. Popularity is not a review.
2. The whole `SKILL.md` and every linked file, including hidden characters, HTML comments and instructions to ignore rules or hide actions.
3. `scripts/`, `bin/`, hooks, MCP files, package install scripts, and commands a skill runs while loading.
4. Network calls, downloads, telemetry, and access to `.env`, home folders, SSH keys or tokens.
5. Automatic updates. Turn them off and review the difference between commits.

Then commit the reviewed files. The [skills CLI](https://github.com/vercel-labs/skills) can pin a commit (`owner/repo@<sha>`), record a content hash and link one copy to several agents. It sends telemetry unless `DO_NOT_TRACK=1` is set. Its hash shows that files are unchanged, not that they are safe.

**Specific to these choices:**

- **Impeccable runs a compiled program.** Its launcher can download the engine into the home folder and checks it against [checksums shipped with the skill](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/scripts/impeccable). Its README warns that [hooks run even when you deny the model's commands](https://github.com/pbakaus/impeccable#good-to-know) and advises reviewing them before unattended runs. Set `DO_NOT_TRACK=1` and `IMPECCABLE_NO_UPDATE_CHECK=1`.
- **Superpowers** loads a logo from its website in an optional visual tool, which reports the version in use. `SUPERPOWERS_DISABLE_TELEMETRY` turns it off ([README](https://github.com/obra/superpowers#visual-companion-telemetry)). The two copied skills do not need that tool.

## Order of work

1. Add `AGENTS.md`, the issue and pull request templates, and a small working `npm run verify`.
2. Add the project skill and two copied Superpowers skills with their links.
3. In each harness, ask which instructions and skills it loaded. This closes the Claude Code and Cursor gaps noted above.
4. Review and add Impeccable and the Cloudflare skills. Add the three.js skills when viewer work starts.
5. Run one small task supervised, then one unattended with low limits. Compare the result with its acceptance checks before allowing longer runs.

## Open questions

- Does `cursor-agent` show linked skills twice, and does it honour the shared Stop hook?
- Should the project move from `cursor-agent` to the unified CLI now? Its update command switches channels, so it should be a deliberate choice.
- Does the linked Codex build of Impeccable work fully in Claude Code? Its text resolves paths from the skill's own folder, so it should, but Claude-specific subagents would be missing.
