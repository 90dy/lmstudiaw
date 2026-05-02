import {
  text,
  type PromptPreprocessorController,
  type ChatMessage,
} from "@lmstudio/sdk";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { configSchematics } from "./configSchematics";
import { resolveWorkdir, ensureAgentDir, agentDir } from "./paths";
import { loadMdDir } from "./registry";

const BUNDLED_COMMANDS = join(__dirname, "..", "commands");
const BUNDLED_SKILLS = join(__dirname, "..", "skills");

export async function preprocess(
  ctl: PromptPreprocessorController,
  userMessage: ChatMessage,
) {
  const cfg = ctl.getPluginConfig(configSchematics);
  const workdir = resolveWorkdir(ctl.getWorkingDirectory(), cfg.get("workdir") as string);
  await ensureAgentDir(workdir);

  const cmdDir = (cfg.get("commandsDir") as string) || BUNDLED_COMMANDS;
  const skillDir = (cfg.get("skillsDir") as string) || BUNDLED_SKILLS;
  const commands = await loadMdDir(cmdDir);
  const skills = await loadMdDir(skillDir);

  const raw = userMessage.getText();

  // ---- /help ----
  if (/^\s*\/help\b/.test(raw)) {
    const list = [
      "## Slash commands",
      ...commands.map((c) => `- \`/${c.name}\` — ${c.description}`),
      "",
      "## Built-in",
      "- `/help` — this help",
      "- `/skills` — list available skills",
      "- `/memory` — view agent memory",
      "- `/clear-memory` — wipe agent memory",
      "- `/todos` — view current todo list",
      "",
      "## Tools available to model",
      "`web_search`, `fetch_url`, `sonar_answer`, `read_file`, `write_file`, `edit_file`, `list_dir`, `glob`, `grep`, `shell_exec`, `todo_write`, `todo_read`, `memory_read`, `memory_write`, `load_skill`, `subagent`",
    ].join("\n");
    return list;
  }

  if (/^\s*\/skills\b/.test(raw)) {
    if (!skills.length) return "No skills found in " + skillDir;
    return ["## Skills", ...skills.map((s) => `- **${s.name}** — ${s.description}`)].join("\n");
  }

  if (/^\s*\/memory\b/.test(raw)) {
    const f = join(agentDir(workdir), "memory.md");
    if (!existsSync(f)) return "Memory is empty.";
    return "## Memory\n\n" + (await readFile(f, "utf-8"));
  }

  if (/^\s*\/clear-memory\b/.test(raw)) {
    const f = join(agentDir(workdir), "memory.md");
    if (existsSync(f)) await (await import("node:fs/promises")).writeFile(f, "", "utf-8");
    return "Memory cleared.";
  }

  if (/^\s*\/todos\b/.test(raw)) {
    const f = join(agentDir(workdir), "todos.json");
    if (!existsSync(f)) return "No todos.";
    try {
      const todos = JSON.parse(await readFile(f, "utf-8"));
      if (!Array.isArray(todos) || !todos.length) return "No todos.";
      return [
        "## Todos",
        ...todos.map(
          (t: any, i: number) =>
            `${i + 1}. [${statusBox(t.status)}] ${t.description}`,
        ),
      ].join("\n");
    } catch {
      return "Could not read todos.";
    }
  }

  // ---- /<command> ... ----
  const slash = raw.match(/^\s*\/([a-zA-Z0-9_-]+)\b\s*([\s\S]*)$/);
  if (slash) {
    const [, name, args] = slash;
    const cmd = commands.find((c) => c.name === name);
    if (cmd) {
      const expanded = cmd.body.replace(/\{\{ARGS\}\}/g, args.trim());
      const sys = await buildSystemContext(workdir, skills);
      return text`
${sys}

---

${expanded}
`;
    }
  }

  // ---- Auto-route: prepend system context (skills index, memory snippet, todos) ----
  const sys = await buildSystemContext(workdir, skills);
  return text`
${sys}

---

${raw}
`;
}

function statusBox(s: string) {
  if (s === "completed") return "x";
  if (s === "in_progress") return "~";
  return " ";
}

async function buildSystemContext(workdir: string, skills: { name: string; description: string }[]) {
  const memFile = join(agentDir(workdir), "memory.md");
  const todosFile = join(agentDir(workdir), "todos.json");

  let memory = "";
  if (existsSync(memFile)) {
    const m = (await readFile(memFile, "utf-8")).trim();
    if (m) memory = m;
  }

  let todos = "";
  if (existsSync(todosFile)) {
    try {
      const arr = JSON.parse(await readFile(todosFile, "utf-8"));
      if (Array.isArray(arr) && arr.length) {
        todos = arr
          .map(
            (t: any, i: number) =>
              `${i + 1}. [${statusBox(t.status)}] ${t.description}`,
          )
          .join("\n");
      }
    } catch {}
  }

  const skillIndex = skills.length
    ? skills.map((s) => `- ${s.name}: ${s.description}`).join("\n")
    : "(none)";

  return text`
You are an autonomous coding & research agent running inside LM Studio (Claude Code / Perplexity Computer style).
Working directory: ${workdir}

# Operating principles
- Plan before acting. For non-trivial tasks, call \`todo_write\` first with a checklist, then update statuses as you go.
- Use \`load_skill\` to fetch detailed instructions before executing a domain-specific task.
- Prefer \`grep\`/\`glob\` over reading whole files. Use \`shell_exec\` for builds, tests, git, package managers.
- Use \`web_search\` + \`fetch_url\` (or \`sonar_answer\`) for any factual claim past your training cutoff.
- For independent or expensive subtasks, delegate via \`subagent\` to keep main context clean.
- Persist durable facts about the project/user with \`memory_write\`. Read on demand with \`memory_read\`.
- Never fabricate file contents or command output. If unsure, run a tool to verify.

# Available skills (call \`load_skill\` with name to read)
${skillIndex}

# Current memory
${memory || "(empty)"}

# Current todos
${todos || "(none)"}
`;
}
