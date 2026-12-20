# OpenAI guidance for the Muscles agent swarm

Checked 2026-12-20 against live OpenAI pages, the `openai/codex` source at tag `rust-v0.177.4`, and the help output of the installed Codex CLI 0.177.4. No model session was started.

How to read the labels:

- **[OpenAI]**: stated on the linked OpenAI page.
- **[Source]**: read in Codex source code at the installed version. It is real behaviour today, not a documented promise, so it can change.
- **[Help]**: printed by the installed `codex` commands.
- **[Inference]**: our conclusion. OpenAI does not say it.
- **[Unverified]**: not confirmed.

## Main conclusions

1. Start with one agent and add a role only when it needs different instructions, tools, permissions or an independent view. OpenAI says this in three separate guides (section 1).
2. Use the manager pattern. The Coordinator keeps control and the other roles return results to it. **[Inference]** from section 1.
3. Custom Codex agents cannot have their own sandbox. A "read-only" role is only read-only if the parent session is. Run roles that need real isolation as separate `codex exec` processes (section 3).
4. In Codex, a subagent inherits the parent's full conversation by default. Independent roles must be started with `fork_turns: "none"`, or they see the reasoning they are meant to check (section 3).
5. Write short, outcome-first role files. Newer models do worse with long step-by-step recipes, repeated rules and "always test" reminders (section 2).
6. Most roles should run on `gpt-6.2-sol`, not on the installed default, `gpt-6.3-astra` at high effort. Astra costs four times as much per token (sections 2 and 5).

## 1. Multi-agent guidance

### When several agents help or hurt

| Use several agents when | Prefer one agent when |
| --- | --- |
| Work splits into independent, bounded tasks | Each step depends on the previous one |
| Separate context improves focus | The task fits in one short run |
| Parallel exploration saves time | Agents would compete for the same mutable resource |
| Comparing independent findings improves coverage | You need a fixed, deterministic order of steps |

Source: **[OpenAI]** [Responses multi-agent guide](https://developers.openai.com/api/docs/guides/responses-multi-agent.md).

- **[OpenAI]** "Start with one agent whenever you can." Add specialists only when they materially improve capability isolation, policy isolation, prompt clarity or trace legibility. Splitting too early adds prompts, traces and approval surfaces without necessarily improving the result. ([Orchestration](https://developers.openai.com/api/docs/guides/agents/orchestration.md))
- **[OpenAI]** The decision to go multi-agent "should be driven by your evals". ([Evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices.md))
- **[OpenAI]** Signs that a split is due: prompts with many conditional branches, or tools that overlap and get confused. ([Practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/))
- **[OpenAI]** In Codex, begin with read-heavy work such as exploration, tests, triage and summarising. Be more careful with parallel writing, because simultaneous edits cause conflicts. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))

### Manager or handoff

| Pattern | Use it when | Who owns the answer |
| --- | --- | --- |
| Manager ("agents as tools") | One agent should stay in control and combine bounded results | The manager |
| Handoff | A specialist should take over that branch of the conversation | The specialist |

Source: **[OpenAI]** [Orchestration](https://developers.openai.com/api/docs/guides/agents/orchestration.md).

- **[OpenAI]** A handoff does not automatically return control to the earlier agent. ([Agents SDK, orchestration](https://openai.github.io/openai-agents-python/multi_agent/))
- **[OpenAI]** Orchestrating through code is more predictable in speed, cost and performance than letting a model decide the flow. One listed pattern is a loop in which an evaluator checks the output until it passes. ([Agents SDK, orchestration](https://openai.github.io/openai-agents-python/multi_agent/))
- **[Inference]** For Muscles: manager pattern throughout. Let the Coordinator choose and rank leads, but put the fixed order (build, review, refute, audit, grade, re-measure) in a script or checklist, so no model can skip a check.

### Delegation

- **[OpenAI]** A good subagent request says how to divide the work, whether to wait for all agents, and what summary to return. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
- **[OpenAI]** Give each task a clear question and expected result. Keep short tasks and dependent steps in the main agent. ([Agents API multi-agent](https://developers.openai.com/api/docs/guides/agents-api/multi-agent.md))
- **[OpenAI]** The best custom agents are "narrow and opinionated": one clear job, a matching set of tools, and instructions that stop drift into nearby work. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
- **[OpenAI]** Return summaries, not raw intermediate output, so the main thread stays clean. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
- **[Source]** Codex's built-in `worker` role tells the parent to assign explicit file ownership and to warn workers that others are editing the same codebase. ([role.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/agent/role.rs))

### Shared state

- **[Source]** Codex subagents share one directory, and each agent sees the others' edits immediately. ([multi_agent_instructions.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/prompts/src/multi_agent_instructions.rs))
- **[OpenAI]** Work needing frequent writes to shared mutable state is a poor fit for several agents. ([Responses multi-agent guide](https://developers.openai.com/api/docs/guides/responses-multi-agent.md))
- **[OpenAI]** For parallel chats, avoid changing the same files and use Git worktrees for separate checkouts. ([Long-running work](https://learn.chatgpt.com/docs/long-running-work.md))
- **[Inference]** Give every shared table one writer: the Tool builder owns the data tables, the Coordinator owns the lead list. Others return proposed changes or write to a file only they own.

### Guardrails

- **[OpenAI]** Layer several guardrails, because one is unlikely to be enough. Bring in a person when retry limits are exceeded or an action is sensitive or irreversible. ([Practical guide](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/))
- **[OpenAI]** Treat retrieved documents, tool results and text from other agents as untrusted input. Validate a routing field in code before choosing the next agent. ([Guardrails](https://developers.openai.com/api/docs/guides/agents/guardrails-approvals.md))
- **[OpenAI]** In the Agents SDK, input guardrails run only for the first agent and output guardrails only for the last. Put checks beside the tool that causes the side effect. ([Guardrails](https://developers.openai.com/api/docs/guides/agents/guardrails-approvals.md))

### Separate graders

- **[OpenAI]** The Agents API "outcomes" feature uses a separate evaluator that reads the workspace files but **cannot see the agent's conversation**. It gets explicit criteria and evidence, and returns `pass` or `needs_revision`. ([Outcomes](https://developers.openai.com/api/docs/guides/agents-api/sessions/outcomes.md))
- **[OpenAI]** For model judges: prefer pairwise comparison or pass/fail, use a detailed rubric, control for answer length, and watch for position and verbosity bias. Start with `gpt-6.3-astra`, check agreement with human labels, and only then optimise for cost. ([Evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices.md))
- **[OpenAI]** Begin with deterministic checks over the `codex exec --json` trace, then add rubric grading. For one skill, 10 to 20 prompts are enough to start, including cases where it should not trigger. ([Testing agent skills](https://developers.openai.com/blog/eval-skills.md))
- **[OpenAI]** The hosted Evals platform shut down on 2026-11-30. OpenAI points to Promptfoo instead. ([Graders](https://developers.openai.com/api/docs/guides/graders.md))
- **[Inference]** Where code can decide (row counts, citation URL present, all three languages filled), use a script. Save model judges for questions of meaning.

### Stopping rules

- **[OpenAI]** Common exits for an agent loop: a final tool call, a required structured output, an error, or a maximum number of turns. ([Practical guide](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/))
- **[OpenAI]** Outcomes allow 1 to 10 evaluations, counting the first check. ([Outcomes](https://developers.openai.com/api/docs/guides/agents-api/sessions/outcomes.md))
- **[OpenAI]** A strong goal names the outcome, how it is verified, constraints, boundaries, how to choose the next attempt, and when to stop as blocked. Hitting a budget is not completion. ([Using Goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex.md))

### Cost

- **[OpenAI]** Subagent runs use more tokens than comparable single-agent runs. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
- **[OpenAI]** One internal OpenAI comparison of a code-cleanup task, subagents included:

| Model and effort | API cost | Findings | Cost per finding |
| --- | ---: | ---: | ---: |
| GPT-6 Astra, ultra | $109.06 | 142 | $0.77 |
| GPT-6.1 Sol, ultra | $15.12 | 131 | $0.12 |
| GPT-6.1 Sol, medium | $5.27 | 86 | $0.06 |

Source: [Maintaining software with the GPT-6 family](https://developers.openai.com/blog/maintaining-software-with-the-gpt-6-family.md). This is one task on earlier models, so treat it as a direction only.

## 2. Models and prompting

### Current models

API prices are US dollars per million tokens, Standard tier, requests up to 272,000 input tokens.

| Model ID | OpenAI recommends it for | Input | Output | Efforts in Codex 0.177.4 |
| --- | --- | ---: | ---: | --- |
| `gpt-6.3-astra` | Hardest end-to-end work, complex investigations, research | $8.00 | $40.00 | low, medium, high, xhigh, max, ultra, persistent |
| `gpt-6.2-sol` | Everyday agents that plan, use tools and check their work | $2.00 | $10.00 | low, medium, high, xhigh, max, ultra |
| `gpt-6.1-terra` | Visual reasoning, computer use, clear writing | $1.00 | $5.00 | low, medium, high, xhigh, max, ultra |
| `gpt-6-luna` | Narrow, repeatable, high-volume work | $0.10 | $0.50 | low, medium, high, xhigh, max |

Sources: **[OpenAI]** [API models](https://developers.openai.com/api/docs/models.md), [Codex models](https://learn.chatgpt.com/docs/models.md), [pricing](https://developers.openai.com/api/docs/pricing.md). Efforts: **[Source]** [models.json](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/models-manager/models.json).

- **[OpenAI]** With a ChatGPT plan, usage is counted in credits at the same 4:1 ratio: Astra 200 in and 1,000 out per million tokens, Sol 50 and 250, Terra 25 and 125, Luna 2.5 and 12.5. ([Codex pricing](https://learn.chatgpt.com/docs/pricing.md))
- **[OpenAI]** GPT-6.3 Astra was released on 2026-12-11. ([What's new](https://learn.chatgpt.com/docs/whats-new/gpt-63-astra.md))
- **[OpenAI]** Codex listings put Astra and Sol 6.2 in the app and CLI, and Terra in the app and CLI. Luna is also listed for the IDE extension. ([Codex models](https://learn.chatgpt.com/docs/models.md))
- **[OpenAI]** `gpt-5.6-sol` and `gpt-5.6-terra` are being retired in Codex, with automatic switching from 2026-12-23. `gpt-5.5` is already gone for ChatGPT sign-in. ([Codex models](https://learn.chatgpt.com/docs/models.md))
- **[Unverified]** Which of these models a given account can use.

### Reasoning effort

- **[OpenAI]** Subagents: when the parent uses Astra 6.3 or Sol 6.2, start with the same model and effort, then raise it for deeper investigation or lower it for quick scans. Start Luna at `high`. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
- **[OpenAI]** In the Responses API, Astra defaults to `medium`, and `xhigh` should be used only when evals show a clear benefit. ([Reasoning](https://developers.openai.com/api/docs/guides/reasoning.md))
- **[Source]** Codex's own default for Astra, Sol 6.2 and Terra is `low`. Luna's is `medium`. ([models.json](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/models-manager/models.json))
- **[OpenAI]** `max` gives one agent more thinking. `ultra` also delegates to subagents. Most tasks need neither. ([Codex models](https://learn.chatgpt.com/docs/models.md))
- **[OpenAI]** Persistent mode lets Astra keep trying for hours and can use substantially more tokens. ([Long-running work](https://learn.chatgpt.com/docs/long-running-work.md))
- **[OpenAI]** Before raising effort, check whether the prompt lacks a success criterion, dependency rule or verification step. Written for GPT-5.6. ([GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md))

### What to remove from older prompts

| Remove or rewrite | Why | Source |
| --- | --- | --- |
| Broad rules on formatting, coding style and frontend design | Try removing them one at a time and compare on the same tasks | [GPT-6.3 guide](https://developers.openai.com/api/docs/guides/latest-model.md) |
| Generic "be concise" | GPT-6.2 Astra is already more concise | [GPT-6.2 guide](https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md) |
| "Always run tests / double-check" | GPT-6 Astra does this itself, so reminders cause needless testing | [Rethinking skills and prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra.md) |
| "Read all these docs before every edit" | Burns context. Say which document matters for which task | [Rethinking skills and prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra.md) |
| Long step-by-step recipes | Over-specific guidance can now hinder results | [Rethinking skills and prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra.md) |
| Strong "ask first" wording added to restrain older models | Astra may take it too seriously and stop early | [Rethinking skills and prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra.md) |
| The same rule stated several times, and ALWAYS or NEVER for judgement calls | Keep absolutes for true invariants | [GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md) |
| "Think step by step" | Unnecessary for reasoning models and sometimes harmful | [Reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices.md) |

**Keep**: the outcome, success criteria, stopping conditions, evidence and permission limits, and the output format. **[OpenAI]** In OpenAI's internal coding-agent evals on GPT-5.6, leaner system prompts scored about 10 to 15% better with 41 to 66% fewer tokens. OpenAI calls these figures directional. ([GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md))

### What to add for the GPT-6 generation

- **[OpenAI]** For unattended work, define how to verify the result and leave room for different approaches. If a blocker affects one part, have the agent finish the rest and explain what it could not complete. ([GPT-6.3 guide](https://developers.openai.com/api/docs/guides/latest-model.md))
- **[OpenAI]** When challenged, the model should weigh the point on its merits, defend sound reasoning and correct specific mistakes. ([GPT-6.3 guide](https://developers.openai.com/api/docs/guides/latest-model.md)) Useful for the exchange between Red team and Captain.
- **[OpenAI]** Final answers must stand alone, without shorthand carried over from reasoning or from other agents. ([GPT-6.2 guide](https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md))
- **[OpenAI]** Say when and how much to delegate. GPT-6 Astra may delegate less than you want. ([GPT-6 guide](https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md))
- **[OpenAI]** Audit skills and `AGENTS.md` for conflicts, because GPT-6 Astra is more sensitive to them. ([GPT-6 guide](https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md))
- **[OpenAI]** Guidance that helps Sol or Luna may over-constrain Astra, so consider every model that will read a shared file. ([Rethinking skills and prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra.md))

The GPT-6.3 page has the newest advice but is short. The GPT-6, 6.2 and 5.6 pages are older, and this report assumes that their advice still broadly applies. **[Inference]**

## 3. Codex specifics

### Agent file format

One agent per TOML file, in `.codex/agents/` (project) or `~/.codex/agents/` (personal). **[OpenAI]** ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))

| Field | Required | Effect | Basis |
| --- | :---: | --- | --- |
| `name` | yes | Identity used when spawning. It wins over the file name | [OpenAI] |
| `description` | yes | Tells the parent when to use the role | [OpenAI] |
| `developer_instructions` | yes | The role prompt | [OpenAI] |
| `model` | no | Fixes the model and beats the spawn request | [OpenAI] |
| `model_reasoning_effort` | no | Fixes the effort and beats the spawn request | [OpenAI] |
| `model_reasoning_summary` | no | `auto`, `concise`, `detailed` or `none` | [OpenAI] |
| `model_verbosity` | no | `low`, `medium` or `high` | [OpenAI] |
| `features.shell_tool`, `.apps`, `.plugins`, `.memories`, `.request_permissions_tool` | no | Only `false` has an effect: it removes the capability | [OpenAI] |
| `[[skills.config]]` with `path` or `name`, and `enabled = false` | no | Turns off one skill | [OpenAI] |
| `skills.bundled.enabled = false` | no | Turns off bundled skills | [OpenAI] |
| `skills.include_instructions = false` | no | Omits the automatic skills block | [OpenAI] |
| `nickname_candidates` | no | Display names. Parsed, but missing from the current page | [Source] |
| `personality` | no | Applied, but missing from the current page | [Source] |
| `service_tier` | no | Parsed, but the docs say the tier follows the root session | [Source], [OpenAI] |

Accepted values come from the [configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference.md). Source fields: [agent_role_config.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/agent-roles/src/agent_role_config.rs) and [role.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/agent/role.rs).

**These do not work in an agent file:** `sandbox_mode`, `approval_policy`, `model_provider` and `mcp_servers` do not override the parent. Instructions can ask an agent not to edit, but that does not create a read-only sandbox. **[OpenAI]** ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))

**[Source]** A malformed agent file is skipped with a startup warning, so a typo can silently remove a role. Subfolders of `agents/` are searched too. ([loader.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/agent-roles/src/loader.rs), [discovery.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/agent-roles/src/discovery.rs))

Example (our own text, in the documented format):

```toml
name = "red_team"
description = "Tries to refute one finished claim or feature. Use after the Captain reports a result."
model = "gpt-6.2-sol"
model_reasoning_effort = "high"
developer_instructions = """
Read docs/agents/red-team.md and follow it.
"""
```

### Starting subagents

- **[OpenAI]** Codex spawns agents after a direct request, or when an applicable `AGENTS.md` or skill asks for it. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md)) **[Source]** At `ultra` effort it may delegate on its own. ([multi_agents.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/session/multi_agents.rs))
- **[Source]** The spawn tool takes `task_name`, `message`, and optionally `agent_type`, `fork_turns`, `model` and `reasoning_effort`. It tells the model to omit `agent_type` "unless explicitly asked", so **name the role explicitly** in the request. ([multi_agents_spec.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/tools/handlers/multi_agents_spec.rs))
- **[Source]** `fork_turns` defaults to `all`, which passes on the parent's history. `none` starts clean, so the message must then contain everything needed. ([spawn.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/tools/handlers/multi_agents_v2/spawn.rs))
- **[OpenAI]** The CLI command `/subagents` switches between running agents. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))

### Limits

| Limit | Value | Basis |
| --- | --- | --- |
| Agents at once, default | 4 including the main agent, so 3 subagents | [Source] [config/mod.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/config/mod.rs) |
| Changing it | `agents.max_concurrent_threads_per_session` counts subagents only. `agents.max_threads` is an old alias | [OpenAI] [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md) |
| Nesting | Subagents can start subagents. No depth limit applies to the current ("v2") system | [Source] [spec_plan.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/tools/spec_plan.rs) |
| `agents.max_depth` | Works only in the older "v1" system (default 1) and is ignored by v2 | [Source] [config_toml.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/config/src/config_toml.rs) |

All four models in section 2 are marked v2 in the installed catalogue. **[Source]** The docs give no default number, only that "Codex chooses the default", so set the limit explicitly. **[Inference]** Since nothing in v2 limits depth, say in the role file which roles may delegate: only Coordinator and Captain.

Project settings, in `.codex/config.toml`:

```toml
[agents]
max_concurrent_threads_per_session = 3
default_subagent_model = "gpt-6.2-sol"
default_subagent_reasoning_effort = "medium"
```

### Running a role unattended

**[Help]** `codex exec` has no option for choosing an agent file. Send the role text as the prompt instead. **[OpenAI]** `codex exec -` reads the whole prompt from standard input. ([Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md))

```bash
cat docs/agents/auditor.md task.md | codex exec - \
  -m gpt-6.2-sol -c model_reasoning_effort='"high"' \
  --sandbox read-only -c approval_policy='"never"' \
  --ephemeral --json \
  --output-schema schemas/auditor.json \
  -o out/auditor.json > out/auditor.trace.jsonl
```

This command was assembled from the documentation and help text. It has not been run. **[Unverified]**

- **[OpenAI]** `--output-schema` requests a final message that fits a JSON Schema, `-o` saves that message, and `--json` prints an event stream. ([Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md))
- **[OpenAI]** API Structured Outputs need an object at the root, every field listed in `required`, and `additionalProperties: false` on every object. ([Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs.md)) **[Inference]** Follow the same rules for `--output-schema`, and represent "missing" as null.
- **[Help]** `-c` is marked deprecated in 0.177.4 but is still listed and described as working. `exec` does not accept `-a`, and there is no effort flag. A named profile (`-p`) is the alternative.
- **[OpenAI]** In unattended runs, an action that needs new approval fails and the error goes back to the parent. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
- **[OpenAI]** Project configuration and project MCP servers load only in trusted projects. `--trust` saves that trust permanently. ([Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md)) Giving trust is the user's decision.
- **[OpenAI]** `--full-auto` is no longer supported, although an older OpenAI post still shows it. ([Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md))

### Sandbox and network

- **[OpenAI]** `codex exec` is read-only by default. Use `--sandbox workspace-write` for edits. ([Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md))
- **[OpenAI]** Commands have no network access by default. Turn it on with `network_access = true` under `[sandbox_workspace_write]`. The `network_proxy` feature can then limit it to named domains. ([Approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security.md))
- **[OpenAI]** Web search is separate from command network access and defaults to `cached`. Use `web_search = "live"` for current pages, and treat results as untrusted. ([Approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security.md))
- **[OpenAI]** In `workspace-write`, `.git`, `.agents` and `.codex` stay read-only. ([Approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security.md)) **[Inference]** Agents cannot rewrite their own Codex role files, and unattended agents probably cannot commit. Let the calling script commit.
- **[OpenAI]** Permission profiles can `deny` reading chosen paths. ([Permissions](https://learn.chatgpt.com/docs/permissions.md)) **[Inference]** Use this, or a folder holding only the submission and rubric, to make the Mock grader truly blind. Read-only mode alone does not hide files.

### How AGENTS.md and skills reach subagents

- **[OpenAI]** Codex joins `AGENTS.md` files from the project root down to the working directory, up to 32 KiB by default. Closer files override earlier ones. ([AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md))
- **[Source]** Subagents inherit the parent's applied instruction snapshot and working directory. The docs do not say outright that subagents receive `AGENTS.md`. ([agents_md_manager.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/agents_md_manager.rs), [child_config.rs](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/agent/child_config.rs))
- **[OpenAI]** Skills are inherited from the parent, and a role can only switch them off. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
- **[OpenAI]** Project skills live in `.agents/skills/<name>/SKILL.md`. ([Build skills](https://learn.chatgpt.com/docs/build-skills.md))
- **[OpenAI]** Since CLI 0.176.0, the model first sees only skill **names and locations**, not descriptions. Use names that describe the task, such as `audit-citations`, or call the skill explicitly with `$name`. ([Build skills](https://learn.chatgpt.com/docs/build-skills.md))
- **[Inference]** Keep `AGENTS.md` to facts every role needs. Anything in it also reaches the Red team and Mock grader, so never put conclusions or expected scores there.

## 4. Rules for writing role prompts

### Stated by OpenAI

1. Give each role one narrow job. ([Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md))
2. Describe the outcome, success criteria, limits, output and stop rules. Leave the path open. ([GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md))
3. State each rule once, and keep absolutes for true invariants. ([GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md))
4. Attach citations to the claims they support, separate inference from fact, report conflicts, and never turn "not found" into "false". ([GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md))
5. Say which actions are allowed without asking and which need approval. ([GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md))
6. Point to documents by situation, not as compulsory reading. ([Rethinking skills and prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra.md))
7. Change one thing at a time and re-run the same test cases. ([GPT-5.6 prompting](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6.md))

### Our inference for Muscles

1. Keep one plain Markdown file per role, for example `docs/agents/<role>.md`, with no tool names specific to one product. Add thin adapters for each harness that point to it. The Claude Code and Cursor formats are outside this report.
2. Keep model and effort in the adapters, because model names differ between products.
3. Start Peer reviewer, Red team, Auditor, Mock grader and Re-measurer with a clean context. Give them the artefact, the criteria and the sources, not the author's reasoning.
4. Make blindness and read-only access technical, not verbal: a separate process, a restricted folder and a read-only sandbox.
5. Have the Re-measurer compute from the raw data before seeing the reported number. A script then compares the two.
6. Use one small result format for all checking roles: `verdict` (`pass`, `fail`, `cannot_tell`), `evidence`, `not_checked`, `next_step`. Allowing `cannot_tell` reduces pressure to guess.
7. Ask the Red team for a reproducible counter-example or source, and accept "no refutation found" as a valid result.
8. Limit every loop, for example to two repair rounds, then return to the Coordinator with the open issue.
9. Record why a lead was dropped and what would reopen it. The Grave digger then checks only those conditions.
10. Do not launch all eleven roles for each task. A small change may need only a Captain, one reviewer and a script.

Suggested skeleton:

```markdown
# Role: <name>
Job: <one sentence>
You receive: <inputs>
Done when: <checks that must be true>
May do without asking: <actions>   Must not do: <true invariants only>
Evidence: <what counts, and what to do when it is missing>
Return: <fields>
Stop when: <done, blocked, or limit reached>
```

## 5. Suggested model and effort per role

**[Inference]** The mapping is ours. It draws on OpenAI's [model selection table](https://developers.openai.com/api/docs/guides/model-selection.md), which suggests Sol high for balanced fact-checking, Astra xhigh for the highest quality, and Luna medium to xhigh for document search. Test it on real Muscles tasks before fixing it.

| Role | Start with | Raise or change when |
| --- | --- | --- |
| Coordinator | `gpt-6.3-astra`, medium | Use Sol high if planning is routine |
| Captain | `gpt-6.2-sol`, medium | Astra medium for 3D, design or work across many parts |
| Tool builder | `gpt-6.2-sol`, medium | High for difficult data merging |
| Librarian | `gpt-6-luna`, high | Sol medium if it misses leads that are worded differently |
| Peer reviewer | `gpt-6.2-sol`, high | Astra high for risky changes |
| Red team | `gpt-6.2-sol`, high | Astra xhigh for key anatomy claims |
| Auditor | `gpt-6.2-sol`, high | Scripts first. Astra high when sources conflict |
| Mock grader | `gpt-6.3-astra`, medium | Move to Sol once it agrees with human scores |
| Re-measurer | `gpt-6.2-sol`, medium | Mostly a script. The model only explains differences |
| Grave digger | `gpt-6-luna`, high | Sol medium to judge whether to reopen a lead |
| Safety reader | `gpt-6.2-sol`, medium | High for ambiguous or sensitive names |

For looking at rendered pages and screenshots, try `gpt-6.1-terra` at medium. OpenAI suggests it for testing apps and websites, with Sol high for better quality. ([Model selection](https://developers.openai.com/api/docs/guides/model-selection.md))

Using the same model as author and checker may repeat the same mistakes. The harness-independent setup could help here, since a checker can run on another vendor's model. **[Inference]**

## 6. Open points

- Whether subagents always receive `AGENTS.md`, and whether `fork_turns: "none"` is honoured as expected, was read in the source but not observed in a run.
- The `codex exec` recipe needs one trial run.
- Only 0.177.4 was checked for agent-file behaviour. If another guide shows a per-agent `sandbox_mode`, the current OpenAI page rules it out.
- Codex 0.179.0 was released on 2026-12-17 ([release](https://github.com/openai/codex/releases/tag/rust-v0.179.0)). **[OpenAI]** In 0.178.0, `codex exec --json` began reporting previously missing tool calls and subagent activity ([release](https://github.com/openai/codex/releases/tag/rust-v0.178.0)). On 0.177.4, do not treat the JSON trace as a complete audit log.
