# Agent swarms: Google guidance, shared standards and the evidence

Checked 2026-12-20. Installed here: `cursor-agent` 2026.11.11 and Google's `agy` 1.5.18.

How to read the evidence:

- A link is the source for the claim beside it.
- **Abstract** means I read only the paper's abstract.
- **Bundle** means I read it in the installed `cursor-agent` program, not in documentation.
- **Inference** means it is my conclusion, not something a source states.
- **Unverified** means I could not confirm it.

I started no model sessions. I ran `cursor-agent --help`, `agy --help` and `agy --version`. Nothing in the recommended setup has been run yet.

## Summary

1. **No shared format for role files exists.** `AGENTS.md` (instructions) and `SKILL.md` (skills) are shared. Agent definitions are not. The newest cross-vendor package format covers skills, MCP servers and hooks, and leaves agents out.
2. **Keep one neutral source file per role and generate four outputs**: `.claude/agents/*.md`, `.codex/agents/*.toml`, `.cursor/agents/*.md` and `.agents/agents/*.md` (Google Antigravity).
3. **Swarms help on work that splits cleanly, and hurt on work that does not.** In the largest controlled study the average gain was about zero, with a range from +80.8% to -70%.
4. **A checking role is not automatically useful.** In one benchmark, model verifiers approved 49% of work that failed the real tests. Checks should run code or open the source, not give an opinion.
5. **Google's coding agent is now Antigravity CLI (`agy`).** It reads `AGENTS.md` and `.agents/skills` with no changes.

## 1. Google's guidance on multi-agent systems

### Start with one agent

Google Cloud's pattern guide (last reviewed 2026-11-13) [recommends starting with a single agent](https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system) and refining its prompt and tools first. It suggests several agents when one must manage several distinct responsibilities. The ADK team gives the same advice: [do not build a nested loop system on day one](https://developers.googleblog.com/developers-guide-to-multi-agent-patterns-in-adk/).

### The patterns that match our roles

The pattern descriptions and costs come from the [Google Cloud guide](https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system). The role mapping is **inference**.

| Google pattern | What it does | Stated cost or risk | Our roles |
| --- | --- | --- | --- |
| Coordinator | A model splits the task and routes the parts | More model calls, tokens and delay than one agent | Coordinator |
| Hierarchical decomposition | Several layers of delegation | Hard to debug, many model calls | Coordinator to Captain |
| Parallel | Independent workers, then a merge step | Merging conflicting results is complex | Several Captains |
| Review and critique | A critic checks work against set criteria | At least one more model call per pass | Peer reviewer, Red team, Auditor |
| Loop | Repeats until an exit condition | Can run forever without a good exit condition | Fix and re-check cycles |
| Swarm | Every agent talks to every other agent | "The most complex and costly" pattern; may not converge | None |
| Human in the loop | Pauses for a person | Needs an outside review step | Owner merges |

Our design is a coordinator with a hierarchy. It is not a "swarm" in Google's sense, and that is good: Google's swarm pattern typically has no central supervisor.

### Agent Development Kit (ADK)

- ADK 2.0 offers [graph, dynamic, collaborative and template workflows](https://adk.dev/workflows/). The first two mix model agents with ordinary code steps.
- Subagents in a collaborative team run in one of three modes: [chat, task or single-turn](https://adk.dev/workflows/collaboration/). Single-turn agents cannot ask the user anything and can run in parallel.
- The ADK guide says an agent's `description` is [effectively its API documentation for the model](https://developers.googleblog.com/developers-guide-to-multi-agent-patterns-in-adk/) that routes work. It also tells parallel agents to write to separate keys to avoid overwriting each other.
- Google also advises [human oversight and least-privilege access for each agent](https://docs.cloud.google.com/architecture/multiagent-ai-system).

ADK is a framework for building agent products. We do not need it to run role files in a coding agent (**inference**).

### Google's own team design

Antigravity ships two multi-agent modes close to our plan:

- **[Swarm](https://antigravity.google/docs/swarm/)** (preview): the conversation becomes a coordinator that does no technical work. Each worker gets a brief stating what it owns, what it must not touch and what "done" means. The coordinator usually adds one verifier for every two to four workers.
- **[Teamwork](https://antigravity.google/docs/teamwork/)**: Explorers are read-only. Workers each own specific files. A Critic reviews, a Challenger builds adversarial tests, an Auditor checks test evidence against real command output, and a Success Auditor does a final pass.

Google's documentation gives no ablation showing how much each role adds.

### Measured results from Google

**"Towards a Science of Scaling Agent Systems"** (Google Research, DeepMind and others) is the strongest single source. The [January 2026 blog post](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) covers 180 configurations. The [current paper](https://arxiv.org/html/2512.08296) covers 260, across six benchmarks and three model families. These figures are from the paper:

| Finding | Figure |
| --- | --- |
| Average effect of using several agents | -0.3% (95% CI -58.7% to +77.2%) |
| Best case: financial analysis with a central coordinator | +80.8% |
| Worst case: step-by-step planning with independent agents | -70.0% |
| SWE-bench Verified, every multi-agent design | -2.1% to -14.9% |
| Extra token cost over one agent | 58% (independent), 285% (central), 515% (hybrid) |
| Point where more agents stop paying off | One agent already scores about 45% |
| Error amplification: independent / central / one agent | 17.2x / 4.4x / 1.0x |
| Picks the best design for unseen configurations | 87% |

Three cautions:

- The 17.2x figure is widely quoted. It is a trace-level measure, and in the paper's full model it has [no significant separate effect](https://arxiv.org/html/2512.08296) (p=0.658). Efficiency and overhead explain the differences better.
- The predictive model explains only part of the variation (cross-validated R² of 0.373).
- With a central coordinator, strong subagents mattered more than a strong coordinator.

**Other Google results:**

- The [AI co-scientist](https://research.google/blog/accelerating-scientific-breakthroughs-with-an-ai-co-scientist/) uses Generation, Reflection, Ranking, Evolution, Proximity and Meta-review agents under a Supervisor. Experts preferred its output on 11 research goals. Google notes the sample was small and that its Elo score is self-rated.
- Google says Teamwork with Gemini 3.7 Flash [solved seven open problems and scored 71% on TCSBench](https://blog.google/innovation-and-ai/technology/developers-tools/antigravity-teamwork-multi-agent/). The post gives no single-agent baseline, so it does not show that the team caused the result.

## 2. Google's current models and coding agent

### Models

IDs, prices and thinking levels are from [Latest Gemini models](https://aistudio.google.com/docs/latest-model.md). Uses are from [Choosing a model](https://aistudio.google.com/docs/choosing-a-model.md). Release dates are from the [changelog](https://aistudio.google.com/docs/changelog.md).

| Model ID | Recommended for | Thinking levels (default in bold) | Price per 1M tokens, in / out | Released |
| --- | --- | --- | --- | --- |
| `gemini-4-carbon` | Long background work, deep verification, audits, proofs | low, **medium**, high | $4 / $20 | 2026-11-10 |
| `gemini-4-neon` | Complex interactive coding, multi-file changes | low, medium, **high**, xhigh | $3 / $15 | 2026-11-18 |
| `gemini-helium` | Parallel subagents, high volume, everyday work | minimal, low, medium, **high**, xhigh | $1.50 / $7.50 | 2026-12-18 |
| `gemini-3.5-flash-lite` | Cheap extraction, translation, summaries | **minimal**, low, medium, high | $0.30 / $2.50 | Not checked |

- Note the ID: it is `gemini-helium`, not `gemini-4-helium`.
- `gemini-4-hydrogen` still works. Google says [Helium succeeds it](https://aistudio.google.com/docs/whats-new-gemini-helium.md).
- `gemini-4-argon` is [deprecated and routes to Carbon](https://aistudio.google.com/docs/models.md) since 2026-12-15.
- Google suggests [planning with Carbon or Neon and executing with Helium](https://aistudio.google.com/docs/choosing-a-model.md).
- Google's advice on thinking is to test every level and [keep the lowest one that meets your quality bar](https://aistudio.google.com/docs/thinking.md). `xhigh` can overthink simple extraction.
- Gemini 4 models [ignore `temperature`, `top_p` and `top_k`](https://aistudio.google.com/docs/whats-new-gemini-4-neon.md), or return an error for out-of-range values. A role file should not rely on them.

### Prompting guide

**I found no prompting guide written for Gemini 4.** The official [prompt design page](https://aistudio.google.com/docs/prompting-strategies.md) has a section for Gemini 3 and a general one on agents. The Gemini 4 "What's new" pages cover API changes, not prompt style. The Gemini 3 advice is:

- Be precise and direct. Avoid persuasive language.
- Use one structure throughout, either XML-style tags or Markdown headings.
- Put the role, key limits and output format first.
- With long material, put the material first and the question last.
- For agents, state how to handle risk, uncertainty, persistence and completeness. Separate low-risk reads from high-risk writes.

### Coding agent: Antigravity CLI

Antigravity CLI [replaced Gemini CLI on 2026-06-18](https://geminicli.com/docs/) for unpaid and Google One users. Gemini CLI [remains available](https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/) with enterprise licences and paid API keys.

| Topic | Current behaviour |
| --- | --- |
| Instructions | Reads `AGENTS.md` and `GEMINI.md` [from the start folder up to the repository root](https://antigravity.google/docs/customization-discovery/). It does not read files in subfolders below. Each file is [cut at 24,000 bytes](https://antigravity.google/docs/rules/) |
| Skills | [`.agents/skills/<name>/SKILL.md`](https://antigravity.google/docs/skills/) |
| Subagents | [`.agents/agents/<name>.md`](https://antigravity.google/docs/subagents/?tab=cli), or `.agents/agents/<name>/agent.md` |
| Required fields | `name` and `description`; the Markdown body is the system prompt |
| Useful optional fields | `tools`, `model` (`inherit`, `flash` or `pro`), `mainAgent`, `subagent`, `commandExecutionPolicy`, `skills`, `mcpServers` |
| Nesting | [10 levels at most](https://antigravity.google/docs/subagents/?tab=cli) |
| Unattended use | [`agy -p "..."`](https://antigravity.google/docs/cli/headless/) with `--output-format json`, `--json-schema`, `--print-timeout` and `--agent` |

Three traps:

- A misspelled name in `tools` [may hang the subagent](https://antigravity.google/docs/subagents/?tab=cli). Google lists this as a known issue.
- In unattended runs, an action that needs approval is refused, but the run [still exits 0](https://antigravity.google/docs/cli/headless/). A script must check the output, not only the exit code.
- A run has [no time limit by default](https://antigravity.google/docs/cli/headless/).

## 3. Shared standards

| Standard | What it covers | Status | Use for us |
| --- | --- | --- | --- |
| [AGENTS.md](https://agents.md/) | Project instructions, plain Markdown, no required fields | Under the Agentic AI Foundation; site claims over 60,000 projects | Yes |
| [Agent Skills](https://agentskills.io/specification) | A folder with `SKILL.md`; `name` and `description` required | Open specification. `.agents/skills/` is a [common convention, not part of the spec](https://agentskills.io/client-implementation/adding-skills-support) | Yes |
| [MCP](https://modelcontextprotocol.io/specification/2026-07-28) | Connects agents to tools and data | Current version 2026-07-28; [Foundation project](https://blog.modelcontextprotocol.io/) | Only when a tool needs it |
| [A2A](https://a2a-protocol.org/latest/) | Connects running agents over a network | Version 1.0; [joined the Foundation in August 2026](https://a2a-protocol.org/latest/blog/) | No |
| [Agent Plugins](https://agent-plugins.org/specification) | A package of skills, MCP servers and hooks | Version 1.1.0 published; [not a Foundation project](https://aaif.io/md/blog/from-skills-and-tools-to-portable-agent-plugins) | Not now |

A2A is for separate running services. Our roles are files in one repository, so it solves a problem we do not have (**inference**).

### Is there a shared role file format?

**No.** The Agent Plugins group says agents, commands and rules [do not yet have consistent semantics or security models across clients](https://aaif.io/md/blog/from-skills-and-tools-to-portable-agent-plugins), and that no further component type is committed. Version 1.1.0 [defines only skills, MCP servers and hooks](https://agent-plugins.org/specification).

What does overlap:

- Claude Code, Cursor and Antigravity all use Markdown with `name` and `description`, then a prompt body. Their other fields differ.
- Cursor [also reads `.claude/agents/`](https://docs.grok.com/build/agents-window/subagents). On a name clash, `.cursor/` wins.
- VS Code [also reads `.claude/agents/`](https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference.md).
- Codex uses [TOML](https://learn.chatgpt.com/docs/agent-configuration/subagents) and needs `name`, `description` and `developer_instructions`.
- `.agents/agents/` is documented by Antigravity. I found no Codex, Claude Code or Cursor documentation saying they read it.

So `.claude/agents/` is the closest thing to a shared folder, but it misses Codex and Antigravity.

### Role files in each harness

| | Claude Code | Codex CLI | Cursor | Antigravity |
| --- | --- | --- | --- | --- |
| Path | [`.claude/agents/*.md`](https://code.claude.com/docs/en/sub-agents) | [`.codex/agents/*.toml`](https://learn.chatgpt.com/docs/agent-configuration/subagents) | [`.cursor/agents/*.md`](https://docs.grok.com/build/agents-window/subagents) | [`.agents/agents/*.md`](https://antigravity.google/docs/subagents/?tab=cli) |
| Prompt goes in | Body | `developer_instructions` | Body | Body |
| Model field | `model` | `model` | `model` | `model` (tier only) |
| Effort field | `effort` | `model_reasoning_effort` | In the model ID, such as `[effort=high]` | None documented for the file |
| Read-only role | `tools` list without edit tools | **Not possible in the file** | `readonly: true` | `tools` list |
| Nested subagents | Three layers by default | Not checked | Main agent and its direct subagents only | 10 levels |

Codex is the odd one. A role file [cannot replace the parent's sandbox](https://learn.chatgpt.com/docs/agent-configuration/subagents), so "do not edit" is only a request. To enforce it, run the role as its own `codex exec`, which [uses a read-only sandbox by default](https://learn.chatgpt.com/docs/non-interactive-mode).

A `tools` list that includes a shell is also not strictly read-only, since a shell can write files (**inference**).

### Cursor and its successor

- Cursor is now [branded Grok Build](https://americanbazaaronline.com/2026/12/01/spacex-rebrands-cursor-grok-build-ai-coding-493530/) (news report, seen in search results only). Its documentation redirects from cursor.com to docs.grok.com, which calls `cursor-agent` the ["legacy CLI"](https://docs.grok.com/build/agents-window/subagents).
- `cursor-agent` still reads `.cursor/agents/` from the project. It [does not read subagents from the home folder](https://docs.grok.com/build/agents-window/subagents).
- The successor terminal tool, `grok`, uses [`.grok/agents/`](https://docs.grok.com/build/features/subagents.md) and reads [`AGENTS.md`](https://docs.grok.com/build/features/project-rules.md). The terminal page does not list the file's fields, so a fifth generated output is **unverified**.
- **Bundle:** version 2026.11.11 also loads `.claude/agents` and `.grok/agents` when third-party loading is on.
- **Bundle:** its frontmatter reader is very simple. It reads one `key: value` per line and does not handle YAML lists or multi-line text. It splits `tools` on commas. It also appears to keep quotation marks as part of the value. Generated Cursor files should use plain, single-line, unquoted values.
- Unattended use, from `cursor-agent --help`: `-p`, `--output-format json`, `--mode plan` or `ask` for read-only work, `--sandbox enabled`, `--trust` and `--model`. `-p` has write and shell access unless limited.
- Their advice: [start with two or three focused subagents](https://docs.grok.com/build/agents-window/subagents), avoid vague descriptions, and avoid 2,000-word prompts. Five parallel subagents use roughly five times the tokens.

**Models.** The [models page](https://docs.grok.com/build/agents-window/models-and-pricing) lists Grok 4.7, 4.6 and 4.5, Composer 2.5, and models from Anthropic, Google, OpenAI and Meta. Third-party models need a Premium plan or higher and are billed at API prices. Legacy Cursor plans keep their own terms.

The page gives display names, not exact IDs. The subagent page uses `composer-2.5` and `claude-opus-5[effort=high]` as examples. `cursor-agent --list-models` shows the IDs for an account. I did not run it.

## 4. Evidence on swarms, 2025 and 2026

### For

| Source | Result | Limits |
| --- | --- | --- |
| [Google scaling study](https://arxiv.org/html/2512.08296) | +80.8% on financial analysis that splits into parts | One of six benchmarks |
| [Anthropic research system](https://www.anthropic.com/engineering/multi-agent-research-system) | 90.2% better than one agent on an internal research test | Vendor measured, older models, about 15 times the tokens of a chat |
| [NP-Bench](https://arxiv.org/abs/2610.07261) (abstract) | Assigning separate scopes up front raised clean merges from 1 of 9 to 9 of 9 | Tests the authors' own tool; small |
| [TeamBench](https://arxiv.org/html/2605.07073v1) | Teams gained 15.7 points on the hardest fifth of tasks | Trailed one agent by 6.8 to 10.1 points on the easiest three fifths |
| [MAST](https://arxiv.org/html/2503.13657) | Adding a check against the overall goal improved one system by 15.6% | One system, older models |

### Against

| Source | Result |
| --- | --- |
| [Google scaling study](https://arxiv.org/html/2512.08296) | Average effect -0.3%. Every design scored lower on SWE-bench Verified |
| [CooperBench](https://arxiv.org/html/2601.13295) | Two coding agents succeeded 30% less often than one agent doing both tasks. Success fell from 68.6% to 46.5% to 30.0% with two, three and four agents |
| [ParallACT](https://arxiv.org/abs/2611.00314) (abstract) | Claude Code fell from 62% to 16% on tasks with conflicting edits. A chat channel recovered little |
| [Equal-budget study](https://arxiv.org/abs/2604.02460) (abstract) | With equal thinking tokens, one agent matched or beat teams on multi-step reasoning |
| [PACE audit](https://arxiv.org/abs/2611.17610) (abstract) | In nine published studies, 53 of 123 apparent wins vanished against a fairer baseline |
| [MAST](https://arxiv.org/html/2503.13657) | Seven open-source systems failed 41% to 86.7% of the time |
| [Coordination study](https://arxiv.org/abs/2608.16801) (abstract) | Naming a coordinator gave no reliable gain. Agents looked for hidden grading material in four fifths of sealed runs |

### Verification by different models

The evidence for mixing model families is real but weaker than usually claimed:

- Nine judges from seven families gave only [about two independent votes](https://arxiv.org/abs/2605.29800) of information. The best single judge matched or beat the panel. (Abstract)
- Larger, more accurate models make [highly correlated errors even across providers](https://arxiv.org/abs/2506.07962). (Abstract, ICML 2025)
- A panel of five vendors' models [trailed one judge chosen with labelled data](https://arxiv.org/abs/2612.11523). The authors conclude that panels need labelled checks, not trust in agreement. (Abstract, AAAI-27)
- In a review test with planted errors, one same-model plus one cross-model review [found 56.7%, against 42.7% for two same-model reviews](https://arxiv.org/abs/2610.01471). The gain was not significantly better than two reviews by the stronger outside model. (Abstract)
- Mixing families improved [multi-agent debate](https://arxiv.org/abs/2502.08788) consistently in one study. (Abstract)
- In a fact-checking study, an auditor from another family was [neither more accurate nor more independent](https://arxiv.org/abs/2611.29687). (Abstract)

**Inference:** keep the owner's rule that the reviewer comes from the other model family. Treat it as finding *different* problems, not as proof of correctness.

### Verifiers and judges

- TeamBench verifiers [approved 49.4% of submissions the real grader rejected](https://arxiv.org/html/2605.07073v1). Removing the verifier raised the average partial score by 5.5 points.
- Enforced permissions did not change pass rates there. However, prompt-only roles had [3.6 times more verifier attempts to edit the worker's code](https://arxiv.org/html/2605.07073v1).
- MAST found many verifiers made [only superficial checks](https://arxiv.org/html/2503.13657), such as whether code compiles.
- Some judges score [their own and their family's output higher](https://arxiv.org/abs/2508.06709). (Abstract)
- Stronger models are [not reliably less self-preferring](https://arxiv.org/abs/2604.22891). (Abstract)
- Formatting bias [was the largest judge bias measured](https://arxiv.org/abs/2604.23178), at 0.10 to 0.76, against 0.04 or less for position. Judges favoured Markdown over plain prose. (Abstract)
- Anthropic found [one judge call with one rubric](https://www.anthropic.com/engineering/multi-agent-research-system) more consistent than several specialised judges.

### Instructions and personas

- Repository instruction files [did not generally improve success and raised cost by over 20%](https://arxiv.org/abs/2602.11988). Agents did follow them, and they helped with unusual project rules. (Abstract)
- Expert personas [did not improve factual accuracy](https://arxiv.org/abs/2512.05858) in a Wharton report. (Title and abstract)
- Another study reports that personas [help tone and safety but damage accuracy](https://arxiv.org/abs/2603.18507). (Title and abstract)

## 5. What this means for the eleven roles

This section is **inference** from the evidence above.

| Role | Access | Model tier | Rule that matters most |
| --- | --- | --- | --- |
| Coordinator | Read, plus the task board | Standard | Splits work by file and topic. Does no content work |
| Captain | Write, own files only | Deep | One line of work, one owner |
| Tool builder | Write, shared tables only | Standard | Only this role changes shared tables |
| Librarian | Read | Fast | Returns a match with its location, or "not found" |
| Peer reviewer | Read | Deep, other family | Reports problems with evidence. Does not fix them |
| Red team | Read and run | Deep, other family | Must produce a failing test or a contrary source |
| Auditor | Read and run | Standard | Opens every citation and recomputes every number |
| Mock grader | Read, rubric only | Standard | Sees plain text with no author, model or earlier score |
| Re-measurer | Run, in a separate copy | Standard | Gets the method and inputs, never the earlier answer |
| Grave digger | Read | Fast | Reopens a lead only if something changed |
| Safety reader | Read | Standard | Checks against a written naming rule |

Further points:

- **Do not run all eleven every time.** A simple change needs one Captain, the automated tests and one reviewer.
- **Use parallel Captains for anatomy research**, where each muscle group is independent. Use one Captain for the 3D viewer, where the parts depend on each other.
- **Let code do the Re-measurer's and Auditor's work where possible.** A script that recomputes a table beats a second model's opinion.
- **Test the checkers.** Plant known errors, such as a wrong muscle origin or a dead citation, and record how many each role finds. Drop a role that finds nothing.
- **Merge roles if they overlap.** Peer reviewer and Red team may prove to be one role. The planted errors will show it.

## 6. Rules for writing role files that work across vendors

### Stated by sources

1. Give each agent [one clear job](https://learn.chatgpt.com/docs/agent-configuration/subagents) and tools that match it.
2. Write the `description` as [precise routing guidance](https://developers.googleblog.com/developers-guide-to-multi-agent-patterns-in-adk/). Say when to use the role.
3. State in each brief [what the worker owns, what it must not touch and what "done" means](https://antigravity.google/docs/swarm/).
4. Set [an exit condition or a maximum number of rounds](https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system).
5. [Never let two workers edit the same file at once](https://antigravity.google/docs/teamwork/).
6. Keep prompts [short and specific](https://docs.grok.com/build/agents-window/subagents).
7. Pass large results [as files with a short reference](https://www.anthropic.com/engineering/multi-agent-research-system), not through chat.
8. Tell the coordinator [how much effort each kind of task deserves](https://www.anthropic.com/engineering/multi-agent-research-system).
9. Choose the [lowest thinking level that passes your tests](https://aistudio.google.com/docs/thinking.md).

### My inference

1. Describe the task and the evidence required. Skip "you are a world-class expert".
2. Assume a subagent knows nothing. State the inputs it needs and where they are.
3. Use plain Markdown headings. Do not name vendor tools, slash commands or models in the body.
4. Say "search the repository", not the name of one harness's search tool.
5. Put permissions in the harness settings, and repeat them in the body as a reminder.
6. Make every role return the same short report: verdict, evidence, what was not checked, next step.
7. Allow "not found" and "could not verify" as normal answers.
8. Keep facts shared by all roles in `AGENTS.md`, and long procedures in skills.
9. Stay well under 24,000 bytes per file. Aim for under 60 lines.

## 7. Recommendation: one source, generated outputs

This design is **inference** and has not been built or tested.

```text
agents/
├── roles/
│   ├── captain.md          # neutral source, edited by hand
│   └── ...
└── harnesses.json          # tier and access mapped to each harness
scripts/build-agents.mjs    # writes the files below

.claude/agents/captain.md   # generated
.codex/agents/captain.toml  # generated
.cursor/agents/captain.md   # generated
.agents/agents/captain.md   # generated, for Antigravity
```

A source file holds only neutral fields:

```markdown
---
name: auditor
description: Checks every number and citation in a finished draft. Use before review.
access: read-run
tier: standard
family: any
---

## Task
## Inputs
## Limits
## Done when
## Report format
```

`harnesses.json` maps `tier` to a model and effort, and `access` to that harness's permission fields. When a model is replaced, only this file changes.

How to make it reliable:

1. **Generate all four outputs and commit them.** Links and shared folders cannot cover Codex's TOML.
2. **Add a `--check` mode** to `npm run verify`. It fails if a generated file differs from its source or was edited by hand.
3. **Start each generated body with a "generated, do not edit" line.** Put it after the frontmatter, because Claude Code [treats a file whose first line is not `---` as having no frontmatter](https://code.claude.com/docs/en/sub-agents).
4. **Write Cursor fields as plain single-line values**, because of the simple reader described above.
5. **Validate `tools` names against a fixed list** for Antigravity, because of the known hang.
6. **For read-only roles in Codex, use a separate `codex exec` run.** The role file cannot enforce the limit.
7. **Use the same role names everywhere.** Cursor then picks its own file over the Claude copy.
8. **Choose the reviewer's family outside the role file.** A Claude Code subagent runs a Claude model by default, so start the other family as a separate command-line run.

Build Claude Code, Codex and Cursor first. Add Antigravity when someone will use it. It should need only one more output template.

Start with four roles: Captain, Peer reviewer, Auditor and Librarian. Add another only when planted errors or real misses show a gap.

## Not verified

- Whether any generated file loads correctly in each harness.
- Exact Cursor model IDs. They were checked afterwards with `cursor-agent --list-models` and are used in `agents/swarm.json`.
- The file fields for `.grok/agents/` in the `grok` terminal tool.
- Greptile's vendor study on models reviewing their own code. The page did not load, so I left out its numbers.
- Papers marked "abstract" were not read in full. Several are preprints.
- Most studies used models older than those now current. Google's study found coordination pays less as a single agent improves, so present-day gains may be smaller.
