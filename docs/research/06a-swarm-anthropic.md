# Swarm research 06a: Anthropic guidance

Collected on 2026-12-20 from official Anthropic pages, for a swarm whose role files must work in Claude Code, Codex CLI and Cursor. Only the Claude side is covered here.

How to read this file:

- A claim with a link is stated by Anthropic on that page.
- **[Inference]** marks my own conclusion.
- **[Unverified]** marks something I could not confirm.

## Main findings

1. **The org chart is real, but it is an observation and not a recommended design.** It is Supplementary Figure 7j of Anthropic's biology paper. The agents created the roles themselves, and a model labelled them afterwards from the logs of 100 teams. The paper does not test whether any role helped.
2. **Anthropic's newest harness advice warns against copying it literally.** It says to avoid fixed sub-agent roles, "e.g., roles that mirror your org chart", and to avoid mandatory delegation ([Unhobbling agent harnesses, 2026-12-08](https://claude.dev/blog/unhobbling-agent-harnesses/)).
3. **What Anthropic does support:** separate verifiers with explicit criteria, work divided by context, one named owner per task, evidence in place of opinions, and hard stopping rules.
4. **[Inference] For Muscles, treat the 11 roles as a menu.** Keep all 11 role files, but start a role only when its trigger is met. A normal issue should need one author and one or two checkers, not eleven agents.

## 1. Where the org chart comes from

### Source

- Paper: "Scaling agentic discovery reveals anomalous biological phenomena", Yoon, Kallenbach, Peng, Molina and others, Anthropic ([PDF](https://assets.claude.com/2f8597c2309bb90e3d0ff585508583bc4a045f3b.pdf)). The roles are in Supplementary Figure 7j, printed page 48, and the method is on printed page 36.
- Companion announcement: [Claude Conjectures](https://www.anthropic.com/conjectures).
- I compared the figure with the brief. All 11 role names, their descriptions and the three groups match.
- The title "Claude's org chart" does not appear in the paper. The only place I found the chart discussed was a third-party page, [AGI Hunt](https://agihunt.info/en/p/1a285a027a66c8e54b269f0d635), which I saw only through a search summary. Who made the titled picture is **[Unverified]**.

### What the project was

All points are from the [paper](https://assets.claude.com/2f8597c2309bb90e3d0ff585508583bc4a045f3b.pdf) unless another link is given.

- Claude agents searched public genomes, proteins and structures for unusual biology. They recorded about 2.3 million unique leads and flagged about 331,000 for further review.
- About 60,000 leads were posted to a forum for people. Scientists engaged with about 2,000, and 270 became published conjectures. Four were tested in the lab and supported.
- The roles come from a separate controlled test. Teams of 1, 10, 30 and 100 agents ran for 24 hours with no human input, offline, with standard programs and 4.9 million papers, at maximum reasoning effort.
- "100 teams" is the number of team logs that were labelled. It is not the size of one swarm.

### How the roles worked together

- Each team was given a coordinating agent and shared messages, leads and code. "Teams also created other roles, such as tool builders, peer reviewers, red teams, and auditors" ([paper, p. 36](https://assets.claude.com/2f8597c2309bb90e3d0ff585508583bc4a045f3b.pdf)).
- In the main campaigns a lead went through this order: other agents critique it, check its novelty and evidence against the literature, try to reproduce the analysis, and another group grades its importance. Only then is it posted for people ([Claude Conjectures](https://www.anthropic.com/conjectures)).
- Grading of the controlled test was done outside the teams. Each lead was rewritten in neutral words, duplicates were merged, and two blinded graders checked every lead rated 4 or higher ([paper, p. 36](https://assets.claude.com/2f8597c2309bb90e3d0ff585508583bc4a045f3b.pdf)).
- Significance ratings used a five-point rubric, about 50 example leads assessed by scientists, medium effort, and two or three ratings per lead ([paper, p. 31](https://assets.claude.com/2f8597c2309bb90e3d0ff585508583bc4a045f3b.pdf)).
- The paper does not publish the role prompts, how many teams had each role, or which roles talked to each other.

### What helped

- **A better model.** Top-rated leads per token rose about 50-fold across six models.
- **A larger team, for speed.** One agent would need an estimated two months to match 24 hours of 100 agents.
- **Blind grading with a rubric and examples**, and a check for grader bias by regrading samples with other models.

### What failed or stayed weak

- **Large teams start slowly and use more tokens per result.** Supplementary Figure 7d-e shows the 100-agent team behind the smaller teams for the first few hundred million output tokens.
- **Teams miss things.** A second 100-agent team found only a little over half of the first team's top-rated leads (read from Supplementary Figure 7f).
- **Plausible is not true.** The authors say the likelihood that a claim is true often depends on experiment, and that wider testing is needed to learn how often conjectures hold.
- The paper reports no failure analysis by role.

### What it cost

The paper gives no dollar figure. These values are my readings from Supplementary Figure 7c-d, for the longest runs of one internal model, so treat them as approximate.

| Team size | Output tokens | Top-rated leads | Output tokens per top-rated lead |
| --------- | ------------- | --------------- | -------------------------------- |
| 1         | 30 million    | 18              | 1.7 million                      |
| 10        | 125 million   | 46              | 2.7 million                      |
| 30        | 710 million   | 98              | 7.2 million                      |
| 100       | 1,450 million | 140             | 10.4 million                     |

**[Inference]** Muscles has no deadline that justifies this price. Small teams are the economical end of the curve.

### Related Anthropic projects with clearer lessons

| Project | Set-up | Cost | Lesson |
| ------- | ------ | ---- | ------ |
| [Fermat's Last Theorem, 2026-11-09](https://claude.dev/blog/safely-scaling-multi-agent-teams-with-fable-5-2/) | 1 lead and 999 helpers, Git and one shared SQL database, no messaging tool | 28.7 hours | The lead created five tables: announce, assign, notes, subtasks, landed. It named crew captains itself. Agents misjudged difficulty: they called 47 of 60 statements infeasible, then proved most of them |
| [C compiler, 2026-02](https://www.anthropic.com/engineering/building-c-compiler) | 16 agents, no orchestrator, tasks locked by a text file in Git | About 2,000 sessions, just under $20,000 | "The task verifier is nearly perfect, otherwise Claude will solve the wrong problem". 16 agents on one undivided task overwrote each other |
| [Scaling agents report, 2026-12-15](https://www.anthropic.com/institute/scaling-agents) | 14 internal tests with 10, 30 and 100 agents | The 100-agent team used 1.14 times the output tokens of the 10-agent team to reach 95% of the final score | Returns per added agent fall, with a scaling factor from 0.38 to 0.91 depending on how well the task splits |

The same report describes a team that smothered itself in process. It demanded a script, version number, memo, practice run and report for every simple command, asked another agent for permission 61,435 times in one day, and added 11 agents for the paperwork ([report](https://www.anthropic.com/institute/scaling-agents)).

## 2. Official guidance on multi-agent work

### When it helps and when it hurts

Use several agents only when one of these holds ([When and how to use them](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them)):

1. Context from one subtask pollutes another.
2. Independent subtasks can run in parallel.
3. Specialised tools or prompts would conflict inside one agent.

It hurts in these cases:

- **Splitting by type of work.** One agent writing features, another writing tests and a third reviewing "creates constant coordination overhead". An agent that handles a feature should also handle its tests ([same page](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them)).
- **Sequential work, same-file edits, or many dependencies** ([agent teams](https://code.claude.com/docs/en/agent-teams)).
- **Work that fits in one context window.** In Anthropic's measurements delegation came out ahead in only two situations: routine work with a long cost tail, and work larger than one context window ([cost guide](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence)).
- **Mandatory delegation.** On a toy support benchmark it raised cost per ticket by about 55% ([Unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)).
- **Many specialists where skills would do.** Across several enterprise deployments, a single agent with skills frequently beat the sub-agent design ([When to fold subagents](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop)).

### Patterns

Start with orchestrator and sub-agents, which "handles the widest range of problems with the least coordination overhead" ([Five coordination patterns](https://claude.com/blog/multi-agent-coordination-patterns)).

| Pattern | Use it when | Main weakness |
| ------- | ----------- | ------------- |
| Generator and verifier | Quality is critical and criteria are explicit | Vague criteria give a rubber stamp |
| Orchestrator and sub-agents | The task splits clearly into short pieces | The lead becomes an information bottleneck |
| Agent teams | Long, independent pieces benefit from a lasting worker | Conflicts on shared files, unclear completion |
| Message bus | Event-driven pipelines | Hard to trace, silent routing failures |
| Shared state | Agents build on each other's findings | Duplicate work and endless reaction loops |

All rows are from the [same article](https://claude.com/blog/multi-agent-coordination-patterns). Production systems often combine them, for example an orchestrator with shared state for one subtask.

### Delegation briefs

- Each sub-agent needs "an objective, an output format, guidance on the tools and sources to use, and clear task boundaries". Short briefs made agents duplicate work and leave gaps ([Research system](https://www.anthropic.com/engineering/multi-agent-research-system)).
- Put scaling rules in the lead's prompt. Anthropic's example is 1 agent with 3 to 10 tool calls for simple fact-finding, 2 to 4 sub-agents for comparisons, and more than 10 only for complex research ([same post](https://www.anthropic.com/engineering/multi-agent-research-system)).
- State the goal, the reasons and the completion criteria. Prescribe steps only when their order or completeness matters ([Unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)).

### Context isolation

- A Claude Code sub-agent starts with a fresh context. It does not see the conversation, the skills already used or the files already read ([sub-agents](https://code.claude.com/docs/en/sub-agents#what-loads-at-startup)).
- It does load the CLAUDE.md files, or AGENTS.md when that is the project file, unless `omitClaudeMd: true` is set ([sub-agents](https://code.claude.com/docs/en/sub-agents#what-loads-at-startup)).
- Return a compact result. Many detailed reports fill the lead's context ([sub-agents](https://code.claude.com/docs/en/sub-agents#run-parallel-research)).

### How many agents at once

- The research system runs 3 to 5 sub-agents in parallel ([Research system](https://www.anthropic.com/engineering/multi-agent-research-system)).
- For agent teams, start with 3 to 5 teammates. "Three focused teammates often outperform five scattered ones" ([agent teams](https://code.claude.com/docs/en/agent-teams#choose-an-appropriate-team-size)).
- Shared resources run out before agents do. A shared GitHub API limit was exhausted in 23 of 24 hours on one day at Anthropic. A written rule saying what the limit is for fixed the simulated version, while charging agents for calls did not ([Multi-agent governance](https://www.anthropic.com/research/multi-agent-governance)).

### Shared state and handoffs

- Let workers write results to files and return a short reference, which avoids the "game of telephone" ([Research system](https://www.anthropic.com/engineering/multi-agent-research-system)).
- Use JSON for status data, plain text for progress notes, and Git for history ([Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)).
- **Name one owner per task.** With no rule, Sonnet 5.5 teams did a shared request exactly once only 20% of the time. A named owner or a "first claim wins" rule reached 100%. When the owner went silent the task stayed undone, and a claim that expires fixed that ([Governance](https://www.anthropic.com/research/multi-agent-governance)).
- **Share evidence, not verdicts.** With a shared board, agents copied earlier opinions and stayed on the wrong answer. Posting only the exact evidence helped Opus 5.5 and Sonnet 5.5, but not Haiku 5.5 ([Governance](https://www.anthropic.com/research/multi-agent-governance)).
- **Retire rules.** Agents added a rule in more than 1 in 5 sampled sessions and deleted one in about 1 in 100. One agent's one-off decision later spread to 24 other tasks as "canon" ([Governance](https://www.anthropic.com/research/multi-agent-governance)).

### Verification by separate agents

- Agents "reliably skew positive when grading their own work". Making a separate evaluator sceptical is easier than making the author self-critical ([Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)).
- A verifier needs the artifact, the success criteria and the tools. It does not need to know why the work was done that way ([When and how](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them)).
- The main failure is "early victory", when the verifier runs one or two checks and passes the work. Ask for the full suite, several scenarios and inputs that should fail ([same page](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them)).
- Early evaluators found real problems and then talked themselves into approving the work. Calibrate with scored examples, a hard threshold per criterion, and several rounds of tuning against a person's judgement ([Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)).
- Anthropic's evaluator used Playwright on the running app before scoring ([Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)). If you choose one test type, pick end-to-end ([Verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)).
- Do not stack reviewers. The Claude Code team prefers tuning one reviewer, and has each round build on earlier rounds ([Verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)).
- Check finished work, not every step. A reviewer on every tool call raised cost by about 89% with no accuracy gain on a toy benchmark ([Unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)).
- A change must not be able to edit the check that judges it ([Verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)).
- Ask a reviewer to report everything and filter in a separate pass. "Only report high-severity issues" can be followed literally and hide findings ([Prompting Opus 5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5)).

### Stopping rules

- Every loop needs a maximum number of rounds and a fallback: escalate to a person, or return the best attempt with caveats ([Five patterns](https://claude.com/blog/multi-agent-coordination-patterns)).
- The Claude Code team stops after three failed rounds and brings in a person ([Verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)).
- Shared-state work needs a time budget, a "no new findings for N cycles" rule, or one agent that decides when the answer is sufficient ([Five patterns](https://claude.com/blog/multi-agent-coordination-patterns)).
- If a run ends with open items, name them and continue at most two or three times ([Prompting Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5)).
- Do not give a token budget that is too small. A 6,000-token countdown cut late tasks resolved from 100% to 41% ([Unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)).

### Token cost

| Measurement | Source |
| ----------- | ------ |
| Multi-agent systems typically use 3 to 10 times the tokens of one agent on the same task | [When and how, 2026-01](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them) |
| Multi-agent systems used about 15 times the tokens of a chat, and single agents about 4 times | [Research system, 2025](https://www.anthropic.com/engineering/multi-agent-research-system) |
| Claude Code agent teams use about 7 times a standard session when teammates run in plan mode | [Costs](https://code.claude.com/docs/en/costs) |
| About a third of agents' output tokens at Anthropic went to checking work in October 2026 | [Scaling report](https://www.anthropic.com/institute/scaling-agents) |
| Running everything at `low` and re-running failures at `high` cost about 40% less than everything at `high`, at the same pass rate (Opus 5.5) | [Cost guide](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence) |

The last row needs outcomes that can be checked automatically.

## 3. Current Claude models

### Models and IDs

Confirmed on the [models overview](https://platform.claude.com/docs/en/models/overview), [choosing a model](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) and [effort](https://platform.claude.com/docs/en/build-with-claude/effort) pages. All four have a 1M-token context window and 128K maximum output.

| Model | Exact ID | Recommended for | Price per million tokens, input / output | Default effort: API / Claude Code |
| ----- | -------- | --------------- | ---------------------------------------- | --------------------------------- |
| Claude Fable 5.2 | `claude-fable-5-2` | Demanding reasoning, long-horizon agentic work | $8 / $40 | `high` / `medium` |
| Claude Opus 5.5 | `claude-opus-5-5` | Long-running agentic coding and knowledge work. The default starting point | $4 / $20 | `medium` / `medium` |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | Well-scoped coding and agent tasks | $2 / $10 | `high` / `medium` |
| Claude Haiku 5.5 | `claude-haiku-5-5` | High-volume simple work: classification, extraction, routing, small sub-agent tasks | From $0.10 / $0.50. Prompts over 100K tokens: $0.50 / $2.50 | `medium` / `medium` |

- Claude Code defaults are from [model configuration](https://code.claude.com/docs/en/model-config). The Haiku price tiers are from [Which Claude model](https://claude.dev/blog/which-claude-model-should-you-build-with/).
- `claude-mythos-5-2` has the same capabilities as Fable 5.2 and is limited to verified organisations ([choosing a model](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model)). It is not relevant here.
- These IDs are pinned snapshots, even without a date ([models overview](https://platform.claude.com/docs/en/models/overview)).

### Effort and thinking

- All four accept `low`, `medium`, `high`, `xhigh` and `max` ([model configuration](https://code.claude.com/docs/en/model-config)).
- The same level name means different amounts of thinking on different models. Test again after changing model ([effort](https://platform.claude.com/docs/en/build-with-claude/effort)).
- Thinking is adaptive and always on for Fable 5.2 and Opus 5.5 ([models overview](https://platform.claude.com/docs/en/models/overview)). Claude Code has no thinking setting per sub-agent, so use effort ([sub-agents](https://code.claude.com/docs/en/sub-agents#extended-thinking-in-subagents)).
- Keep `xhigh` and `max` for work where you measured a gain ([Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5), [Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5)).
- When a model falls short, first give it a way to verify its work, then raise effort one level, then move up one model at a lower effort ([Which Claude model](https://claude.dev/blog/which-claude-model-should-you-build-with/)).

### Anthropic's starting points by kind of work

From the table in [Which Claude model should you build with](https://claude.dev/blog/which-claude-model-should-you-build-with/):

| Work | Model | Effort |
| ---- | ----- | ------ |
| Leading many sub-agents, architecture planning, major migrations | Fable 5.2 | `medium`, then `high` |
| Everyday engineering and debugging | Opus 5.5 | `medium`, then `high` |
| Well-scoped coding from a spec | Sonnet 5.5 | `medium`, then `high` |
| Repeated investigation, review or drafting | Sonnet 5.5 | `medium` |
| Sub-agents that search files, read logs or summarise | Haiku 5.5 or Sonnet 5.5 | Model default |
| Classification, tagging, extraction | Haiku 5.5 | `medium` |

One caution about the first row: on a defect-search benchmark with Sonnet 5.5 workers, Fable 5.2 as the lead cost 19% more than Opus 5.5 as the lead and scored about the same ([cost guide](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence)).

### What to stop doing in older prompts

| Stop | Do this instead | Source |
| ---- | --------------- | ------ |
| "Double-check your work", "verify twice" | Run one real check against clear completion criteria | [Unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/) |
| IMPORTANT, MUST, CRITICAL, "be extra careful" | Plain wording, and set effort | [Unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/) |
| "Write out your reasoning", scratchpads, think tools | Ask for a short explanation or the evidence. Requests to reproduce reasoning can be refused | [Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5) |
| "Think less", "answer directly" | Lower the effort level | [Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2) |
| Standing orders to delegate | Say when delegation is worth its cost | [Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2) |
| Bare "never" rules | Give the scope, reason and exceptions. Fable 5.2 treats "never" as absolute | [Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2) |
| Broad approval rules | List the risky steps, and name routine steps that need no approval | [Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2) |
| "Stop at the first error" | Let the agent work through ordinary errors. Stop only at real blockers | [Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2) |
| "Minimize tool calls" | Remove it. It discourages needed searches | [Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5) |

### Advice specific to one model

- **Fable 5.2** can stop before the work is done, more often at `low` and `medium`. It restructures code when told it owns the codebase, and leaves the structure alone otherwise ([Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2)).
- **Opus 5.5** in unattended runs may end a turn with a progress report. Keep a checklist file, and name the kinds of early stop to avoid. It is much less likely than Opus 5 to state a wrong figure or cite the wrong source ([Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5)).
- **Sonnet 5.5** can check in early at `low` and `medium`, and can skip running a check at `low`. At `xhigh` and `max` it may start its own review rounds. It may also answer from memory, so tell it to look up facts that may have changed ([Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5)).
- **Haiku 5.5** needs today's date when it searches, and needs an instruction to run a real check after code changes. Use `high` for strict instruction following ([Haiku 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5)).
- **Biology safeguards** exist on these models. For Opus 5.5, Sonnet 5.5 and Haiku 5.5, Anthropic says everyday health and educational questions are not affected ([Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5)). **[Inference]** Anatomy content should pass, but a run should report a refusal instead of hiding it.

The removal of "double-check" lines and the "run a real check" instruction for Sonnet and Haiku do not conflict. The first is a vague ritual. The second names a command and what does not count as a check.

## 4. Claude Code specifics

Version 2.1.353 was used, which is newer than every minimum version mentioned below.

### Role file format

A role is a Markdown file in `.claude/agents/` (project) or `~/.claude/agents/` (personal). It has YAML frontmatter, and the body becomes the sub-agent's system prompt in place of the Claude Code system prompt ([sub-agents](https://code.claude.com/docs/en/sub-agents#write-subagent-files)).

All supported fields, from the [frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference):

| Field | Required | Meaning |
| ----- | -------- | ------- |
| `name` | Yes | Unique ID, up to 256 characters, no `:`, must not start with `-` |
| `description` | Yes | When Claude should delegate to this role |
| `tools` | No | Allowed tools, as a comma-separated string or YAML list. Inherits all when omitted |
| `disallowedTools` | No | Tools to remove. `Bash(git push *)` removes all of Bash |
| `model` | No | `sonnet`, `opus`, `haiku`, `fable`, a full ID, or `inherit` |
| `effort` | No | `low`, `medium`, `high`, `xhigh`, `max` |
| `permissionMode` | No | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan`, `manual` |
| `maxTurns` | No | Turn limit. Output is then marked partial and can be resumed |
| `skills` | No | Skills loaded in full at start |
| `mcpServers` | No | Extra MCP servers, by name or inline |
| `hooks` | No | Hooks scoped to this role |
| `memory` | No | Persistent notes: `user`, `project` or `local`. Also adds Read, Write and Edit |
| `background` | No | `true` keeps it in the background |
| `omitClaudeMd` | No | `true` starts it without project and user instructions |
| `isolation` | No | `worktree` gives it its own checkout, from the default branch |
| `autoCompactWindow` | No | Compact earlier, 100000 tokens or more |
| `initialPrompt` | No | First user turn when the role runs as the main session |
| `color` | No | Display colour |
| `experimental` | No | Map. `cacheTtl: 5m` or `1h` |

Points that matter for portable role files:

- Unknown fields are ignored without an error ([frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)). **[Inference]** A shared role file can therefore carry extra neutral keys, but a misspelled Claude field also fails silently.
- A file without `name`, without `description`, or with broken YAML is skipped ([sub-agents](https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips)). `claude plugin validate .claude/agents` finds only files whose YAML does not parse.
- Claude Code reads `AGENTS.md` by default when there is no `CLAUDE.md` or `CLAUDE.local.md` in the working directory or above it. It does not read instructions under `.agents/` ([memory](https://code.claude.com/docs/en/memory#agents-md)).
- **[Inference]** Keep the project rules in one `AGENTS.md` and the role bodies in one neutral folder, and generate the `.claude/agents/` files from them. Whether `.claude/agents/` accepts symlinks is **[Unverified]**. The docs confirm symlinks only for `.claude/rules/`.

### Limits

| Limit | Default | Change it with |
| ----- | ------- | -------------- |
| Nesting | Three layers below the main conversation | `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` |
| Sub-agents at once | At least 20 per session | `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` |
| Total sub-agents per session | No limit | None |
| Workflow agents at once | Up to 16, fewer on small machines | `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS` (1 to 256) |
| `agent()` calls per workflow run | 1,000 | Not documented |

Sources: [sub-agents](https://code.claude.com/docs/en/sub-agents#let-subagents-spawn-their-own-subagents) and [workflows](https://code.claude.com/docs/en/workflows#behavior-and-limits).

- To stop a role from starting others, leave `Agent` out of `tools` ([sub-agents](https://code.claude.com/docs/en/sub-agents#let-subagents-spawn-their-own-subagents)).
- `Agent(worker, researcher)` limits which roles can be started, but only when the file runs as the main session with `claude --agent` ([sub-agents](https://code.claude.com/docs/en/sub-agents#restrict-which-subagents-can-be-spawned)).

### Agent teams and workflows

| | Agent teams | Dynamic workflows |
| - | ----------- | ----------------- |
| What it is | A lead plus separate sessions that message each other and share a task list | A JavaScript script that starts sub-agents and holds the plan and results |
| Status | Experimental, off by default. Set `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` | Available on all paid plans. On Pro, turn it on in `/config` |
| Works with `claude -p` | No | Yes |
| Reuses role files | Yes, but ignores `skills` | Uses sub-agents, in the same model order |
| Limits | One team per session, no nested teams, no worktree isolation | No user input mid-run, resumable only in the same session |

Sources: [agent teams](https://code.claude.com/docs/en/agent-teams), [workflows](https://code.claude.com/docs/en/workflows), [run agents in parallel](https://code.claude.com/docs/en/agents).

**[Inference]** Neither one is portable to Codex or Cursor. Keep the coordination protocol in files and GitHub Issues, and treat both features as optional accelerators.

### Running a role unattended

This command is assembled from the documentation. I did not run it.

```bash
claude -p "Audit the facts in <file>. Follow the brief in <brief file>." \
  --agent auditor \
  --model claude-opus-5-5 --effort medium \
  --permission-mode dontAsk --permission-prompts none \
  --allowedTools "Read,Grep,Glob" \
  --max-turns 40 --max-budget-usd 3 \
  --output-format json
```

- `--agent` runs the session as that role. `--max-turns` and `--max-budget-usd` work in print mode only, and sub-agent spend counts toward the budget. Spend can pass the cap, so leave headroom ([CLI reference](https://code.claude.com/docs/en/cli-reference)).
- `dontAsk` denies everything that would prompt, except what you allowed. `--permission-prompts none` stops the run from waiting for an answer ([headless](https://code.claude.com/docs/en/headless)).
- For roles that write, `--permission-mode auto` has a classifier review actions. A role's own `permissionMode` is then ignored ([permission modes](https://code.claude.com/docs/en/permission-modes), [sub-agents](https://code.claude.com/docs/en/sub-agents#permission-modes)).
- Add `--json-schema` for a fixed report shape. Check `is_error`, and check that `structured_output` exists ([headless](https://code.claude.com/docs/en/headless)).
- `--bare` skips `.claude/agents/`, AGENTS.md and hooks, and it does not use the subscription login. It will become the default for `-p`, so scripts should not depend on today's default ([headless](https://code.claude.com/docs/en/headless)).
- After 10 minutes of idle waiting, `claude -p` stops background sub-agents and drops their partial results. Change this with `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS` ([headless](https://code.claude.com/docs/en/headless)).
- `/goal <condition>` works with `-p`. A separate small model checks the condition after each turn, but reads only the conversation, so the agent must show its test output ([goal](https://code.claude.com/docs/en/goal)).

## 5. Rules for our role prompts

### Stated by Anthropic

1. Give the objective, the reason, the completion criteria, the output format, the sources or tools, and the boundaries.
2. Prescribe steps only where order or completeness matters.
3. Write rules in plain words, with scope and reason. Leave out capital-letter warnings.
4. Control depth with effort, not with "be thorough" or "think hard".
5. Never ask for the reasoning itself. Ask for evidence and a short explanation.
6. Say when delegation is worth it. Do not make it mandatory.
7. Give each verifier explicit criteria, a full check to run, and inputs that should fail.
8. Ask reviewers for every finding with a severity, and filter later.
9. Give each task one owner, and let claims expire.
10. Cap every loop at about three rounds, then go to a person.
11. Name the early stops to avoid and the approvals to keep.
12. Delete rules whose reason has gone.

Sources for these are in sections 2 and 3.

### My inferences for Muscles

1. **Trigger each role.** The role file should begin with "Start this role when" and "Do not start this role when".
2. **Make one Captain own one muscle group or one feature from source to test.** Content, code and Playwright tests for that slice share context.
3. **Hide the author's argument from blind roles.** The Mock grader gets the neutral text and the rubric only. In Claude Code, set `omitClaudeMd: true` and give it read-only tools. The setting works only when the role is started as a sub-agent. A session started with `claude --agent` still loads the project instructions ([sub-agents](https://code.claude.com/docs/en/sub-agents)), so a blind run from a script needs `--bare` or a folder without them.
4. **Have checkers record a verdict with evidence before they read other reviews.** This is the practical form of "quotes only".
5. **Use scripts where a script can decide.** Counts, ID matches, missing translations and broken links belong to a script that the Auditor or Re-measurer runs.
6. **Keep checks out of the author's reach.** Rubrics, schemas and acceptance tests should come from the main branch when a pull request is judged.
7. **Keep the shared body free of Claude terms.** Put model, effort, tools and permissions in the generated header for each tool.
8. **Test the swarm against one agent.** Take about 10 real issues, compare score and cost, and remove roles that find nothing.

### Suggested roles, models and effort

These are **[Inference]**, based on Anthropic's table in section 3. `PRODUCT.md` already fixes part of this: design work uses Fable, worker tasks use Sonnet, and the reviewer comes from a different model family than the author. The verification rows therefore apply when Claude is the reviewing family.

| Role | When to start it in Muscles | Claude model | Effort |
| ---- | --------------------------- | ------------ | ------ |
| Coordinator | Planning a milestone, splitting issues | Fable 5.2. Opus 5.5 is the cheaper option to test | `medium`, then `high` |
| Captain | One muscle group or feature | Sonnet 5.5. Opus 5.5 if the work is hard | `medium`, then `high` |
| Tool builder | A shared table, schema or script is missing | Sonnet 5.5 | `medium`, then `high` |
| Librarian | Before new work, to find existing facts, issues and code | Haiku 5.5. Sonnet 5.5 if it must judge sources | `medium` |
| Peer reviewer | Every pull request | Opus 5.5 | `medium` |
| Red team | Disputed facts, clinical notes, risky changes | Opus 5.5 | `high` |
| Auditor | Every content change: numbers and citations | Opus 5.5 | `medium` |
| Mock grader | Choosing between options, scoring quiz quality | Sonnet 5.5 | `high` |
| Re-measurer | A count or metric is published | Haiku 5.5, running a script | `medium` |
| Grave digger | At a milestone, or when a blocker changed | Sonnet 5.5 | `medium` |
| Safety reader | Names and wording in Russian, English and Latin, and no medical advice | Sonnet 5.5 | `high` |

In the paper the Safety reader "checks naming of subjects". The paper does not explain this further, so the Muscles meaning above is my adaptation.

## Gaps and limits

- The paper gives no role prompts, no dollar cost and no test of individual roles.
- Values read from Supplementary Figure 7 are estimates from a chart.
- Anthropic's support-desk figures (55%, 89%, 41%) come from its own toy benchmark.
- Some guidance pages are older than the current models. The research-system post is from 2025, and the 3 to 10 times token range was published in January 2026.
- I did not run any role file or command, and I did not check how Codex CLI or Cursor read `.claude/agents/`.
