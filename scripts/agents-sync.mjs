// Generates each tool's agent files from agents/. Run `pnpm agents:sync` after editing a role.
// With --check it changes nothing and fails if a generated file is missing, stale or left over.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const check = process.argv.includes("--check");
const { roles } = JSON.parse(readFileSync("agents/swarm.json", "utf8"));
const problems = [];

function readRole(name) {
  const text = readFileSync(`agents/roles/${name}.md`, "utf8");
  const match = text.match(
    /^---\nname: (.+)\ndescription: (.+)\n---\n\n([\s\S]+)$/,
  );
  if (!match || match[1] !== name)
    throw new Error(
      `agents/roles/${name}.md needs name and description lines that match the file name`,
    );
  if (/: |["#]/.test(match[2]))
    throw new Error(
      `${name}: keep the description plain, without colons, quotes or #. Cursor reads only simple values`,
    );
  return { description: match[2], body: match[3].trim() };
}

const wanted = new Map();
for (const [name, role] of Object.entries(roles)) {
  const { description, body } = readRole(name);
  const source = `Generated from agents/roles/${name}.md by pnpm agents:sync. Edit that file instead.`;
  const readOnly = role.kind === "check" || role.kind === "scout";
  const report =
    role.kind === "check"
      ? "\n\nReturn these fields: verdict, summary, findings (severity, claim, location, evidence, fix), scores, not_checked, next_step. Use an empty list where a field does not apply."
      : "";
  const limits = readOnly
    ? "\n\nDo not change files, and do not start other agents."
    : role.kind === "worker"
      ? "\n\nDo not start other agents."
      : "";

  if (role.claude) {
    const [model, effort] = role.claude;
    const header = [
      `name: ${name}`,
      `description: ${JSON.stringify(description)}`,
      `model: ${model}`,
      `effort: ${effort}`,
    ];
    if (role.blind) header.push("tools: Read", "omitClaudeMd: true");
    else if (readOnly)
      header.push("disallowedTools: Edit, Write, NotebookEdit, Agent");
    else if (role.kind === "worker") header.push("disallowedTools: Agent");
    if (role.skills) header.push(`skills: [${role.skills.join(", ")}]`);
    wanted.set(
      `.claude/agents/${name}.md`,
      `---\n${header.join("\n")}\n---\n\n<!-- ${source} -->\n\n${body}${report}${limits}\n`,
    );
  }
  if (role.codex) {
    const [model, effort] = role.codex;
    const text = `${body}${report}${limits}`;
    if (text.includes("'''"))
      throw new Error(`${name}: role text cannot contain three single quotes`);
    wanted.set(
      `.codex/agents/${name}.toml`,
      `# ${source}\nname = "${name}"\ndescription = ${JSON.stringify(description)}\nmodel = "${model}"\nmodel_reasoning_effort = "${effort}"\ndeveloper_instructions = '''\n${text}\n'''\n`,
    );
  }
}

for (const [name, role] of Object.entries(roles)) {
  // Cursor runs both families, so its checkers can come from the other one than its Claude builders.
  const { description, body } = readRole(name);
  const [model, effort] = role.kind === "check" ? role.codex : role.claude;
  const readOnly = role.kind === "check" || role.kind === "scout";
  const fields =
    role.kind === "check"
      ? "\n\nReturn these fields: verdict, summary, findings (severity, claim, location, evidence, fix), scores, not_checked, next_step."
      : "";
  wanted.set(
    `.cursor/agents/${name}.md`,
    `---\nname: ${name}\ndescription: ${description}\nmodel: ${model}-${effort}\n${readOnly ? "readonly: true\n" : ""}---\n\n<!-- Generated from agents/roles/${name}.md by pnpm agents:sync. Edit that file instead. -->\n\n${body}${fields}${role.kind === "lead" ? "" : "\n\nDo not start other agents."}${readOnly ? " Do not change files." : ""}\n`,
  );
}

const sources = new Set(Object.keys(roles).map((name) => `${name}.md`));
for (const file of readdirSync("agents/roles")) {
  if (!sources.has(file))
    problems.push(`agents/roles/${file} is not listed in agents/swarm.json`);
}
for (const [path, text] of wanted) {
  if (existsSync(path) && readFileSync(path, "utf8") === text) continue;
  if (check) problems.push(`${path} is missing or out of date`);
  else {
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, text);
  }
}
for (const dir of [".claude/agents", ".codex/agents", ".cursor/agents"]) {
  for (const file of existsSync(dir) ? readdirSync(dir) : []) {
    if (wanted.has(`${dir}/${file}`)) continue;
    if (check) problems.push(`${dir}/${file} has no role behind it`);
    else rmSync(join(dir, file));
  }
}

// Claude Code reads skills only from .claude/skills, so every shared skill needs a link there.
for (const entry of readdirSync(".agents/skills", { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const link = `.claude/skills/${entry.name}`;
  let target = "";
  try {
    target = readlinkSync(link);
  } catch {}
  if (target !== `../../.agents/skills/${entry.name}`)
    problems.push(`${link} must link to ../../.agents/skills/${entry.name}`);
}
for (const name of readdirSync(".claude/skills")) {
  if (!existsSync(`.agents/skills/${name}/SKILL.md`))
    problems.push(`.claude/skills/${name} has no skill behind it`);
}
// A CLAUDE.md would stop Claude Code from reading AGENTS.md.
if (existsSync("CLAUDE.md"))
  problems.push("Remove CLAUDE.md: AGENTS.md is the only instruction file");

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(
  `${Object.keys(roles).length} roles, ${wanted.size} generated files ${check ? "are up to date" : "written"}`,
);
