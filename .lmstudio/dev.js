"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/configSchematics.ts
var import_sdk, configSchematics;
var init_configSchematics = __esm({
  "src/configSchematics.ts"() {
    "use strict";
    import_sdk = require("@lmstudio/sdk");
    configSchematics = (0, import_sdk.createConfigSchematics)().field(
      "workdir",
      "string",
      {
        displayName: "Working directory",
        hint: "Absolute path. Empty = plugin working dir. Computer tools are sandboxed here."
      },
      ""
    ).field(
      "perplexityApiKey",
      "string",
      {
        displayName: "Perplexity API Key (optional)",
        hint: "If set, web_search uses Perplexity Sonar. Otherwise uses DuckDuckGo (no key).",
        isProtected: true
      },
      ""
    ).field(
      "sonarModel",
      "string",
      { displayName: "Sonar model", hint: "sonar | sonar-pro | sonar-reasoning-pro" },
      "sonar-pro"
    ).field(
      "skillsDir",
      "string",
      {
        displayName: "Skills directory",
        hint: "Folder with skill .md files. Empty = use bundled skills/ folder."
      },
      ""
    ).field(
      "commandsDir",
      "string",
      {
        displayName: "Commands directory",
        hint: "Folder with slash command .md files. Empty = use bundled commands/ folder."
      },
      ""
    ).field(
      "enableShell",
      "boolean",
      { displayName: "Enable shell_exec", hint: "Disable for safer sandbox." },
      true
    ).field(
      "shellTimeoutMs",
      "numeric",
      { displayName: "Shell timeout (ms)", min: 1e3, max: 6e5, int: true },
      12e4
    ).field(
      "subagentModel",
      "string",
      {
        displayName: "Subagent model key",
        hint: "Empty = current model. Use a model identifier from `lms ls`."
      },
      ""
    ).build();
  }
});

// src/paths.ts
function resolveWorkdir(pluginCwd, configured) {
  return configured && configured.trim() ? configured : pluginCwd;
}
function safeJoin(base, sub) {
  const target = sub ? (0, import_node_path.isAbsolute)(sub) ? sub : (0, import_node_path.resolve)(base, sub) : base;
  const rel = (0, import_node_path.relative)(base, target);
  if (rel.startsWith("..") || (0, import_node_path.isAbsolute)(rel)) return null;
  return target;
}
function agentDir(workdir) {
  return (0, import_node_path.join)(workdir, ".agent");
}
async function ensureAgentDir(workdir) {
  const dir = agentDir(workdir);
  if (!(0, import_node_fs.existsSync)(dir)) await (0, import_promises.mkdir)(dir, { recursive: true });
  return dir;
}
var import_node_path, import_promises, import_node_fs;
var init_paths = __esm({
  "src/paths.ts"() {
    "use strict";
    import_node_path = require("node:path");
    import_promises = require("node:fs/promises");
    import_node_fs = require("node:fs");
  }
});

// src/registry.ts
function parseFrontmatter(src) {
  if (!src.startsWith("---")) return { fm: {}, body: src };
  const end = src.indexOf("\n---", 3);
  if (end < 0) return { fm: {}, body: src };
  const head = src.slice(3, end).trim();
  const body = src.slice(end + 4).replace(/^\s*\n/, "");
  const fm = {};
  for (const line of head.split("\n")) {
    const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (m) fm[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
  }
  return { fm, body };
}
async function loadMdDir(dir) {
  if (!(0, import_node_fs2.existsSync)(dir)) return [];
  const entries = await (0, import_promises2.readdir)(dir, { withFileTypes: true });
  const out = [];
  for (const e of entries) {
    if (!e.isFile() || (0, import_node_path2.extname)(e.name) !== ".md") continue;
    const path = (0, import_node_path2.join)(dir, e.name);
    const raw = await (0, import_promises2.readFile)(path, "utf-8");
    const { fm, body } = parseFrontmatter(raw);
    const name = fm.name || (0, import_node_path2.basename)(e.name, ".md");
    const description = fm.description || firstLine(body) || "";
    out.push({ name, description, body, frontmatter: fm, path });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
function firstLine(s) {
  const line = s.split("\n").find((l) => l.trim().length > 0) || "";
  return line.replace(/^#+\s*/, "").trim();
}
var import_promises2, import_node_path2, import_node_fs2;
var init_registry = __esm({
  "src/registry.ts"() {
    "use strict";
    import_promises2 = require("node:fs/promises");
    import_node_path2 = require("node:path");
    import_node_fs2 = require("node:fs");
  }
});

// src/promptPreprocessor.ts
async function preprocess(ctl, userMessage) {
  const cfg = ctl.getPluginConfig(configSchematics);
  const workdir = resolveWorkdir(ctl.getWorkingDirectory(), cfg.get("workdir"));
  await ensureAgentDir(workdir);
  const cmdDir = cfg.get("commandsDir") || BUNDLED_COMMANDS;
  const skillDir = cfg.get("skillsDir") || BUNDLED_SKILLS;
  const commands = await loadMdDir(cmdDir);
  const skills = await loadMdDir(skillDir);
  const raw = userMessage.getText();
  if (/^\s*\/help\b/.test(raw)) {
    const list = [
      "## Slash commands",
      ...commands.map((c) => `- \`/${c.name}\` \u2014 ${c.description}`),
      "",
      "## Built-in",
      "- `/help` \u2014 this help",
      "- `/skills` \u2014 list available skills",
      "- `/memory` \u2014 view agent memory",
      "- `/clear-memory` \u2014 wipe agent memory",
      "- `/todos` \u2014 view current todo list",
      "",
      "## Tools available to model",
      "`web_search`, `fetch_url`, `sonar_answer`, `read_file`, `write_file`, `edit_file`, `list_dir`, `glob`, `grep`, `shell_exec`, `todo_write`, `todo_read`, `memory_read`, `memory_write`, `load_skill`, `subagent`"
    ].join("\n");
    return list;
  }
  if (/^\s*\/skills\b/.test(raw)) {
    if (!skills.length) return "No skills found in " + skillDir;
    return ["## Skills", ...skills.map((s) => `- **${s.name}** \u2014 ${s.description}`)].join("\n");
  }
  if (/^\s*\/memory\b/.test(raw)) {
    const f = (0, import_node_path3.join)(agentDir(workdir), "memory.md");
    if (!(0, import_node_fs3.existsSync)(f)) return "Memory is empty.";
    return "## Memory\n\n" + await (0, import_promises3.readFile)(f, "utf-8");
  }
  if (/^\s*\/clear-memory\b/.test(raw)) {
    const f = (0, import_node_path3.join)(agentDir(workdir), "memory.md");
    if ((0, import_node_fs3.existsSync)(f)) await (await import("node:fs/promises")).writeFile(f, "", "utf-8");
    return "Memory cleared.";
  }
  if (/^\s*\/todos\b/.test(raw)) {
    const f = (0, import_node_path3.join)(agentDir(workdir), "todos.json");
    if (!(0, import_node_fs3.existsSync)(f)) return "No todos.";
    try {
      const todos = JSON.parse(await (0, import_promises3.readFile)(f, "utf-8"));
      if (!Array.isArray(todos) || !todos.length) return "No todos.";
      return [
        "## Todos",
        ...todos.map(
          (t, i) => `${i + 1}. [${statusBox(t.status)}] ${t.description}`
        )
      ].join("\n");
    } catch {
      return "Could not read todos.";
    }
  }
  const slash = raw.match(/^\s*\/([a-zA-Z0-9_-]+)\b\s*([\s\S]*)$/);
  if (slash) {
    const [, name, args] = slash;
    const cmd = commands.find((c) => c.name === name);
    if (cmd) {
      const expanded = cmd.body.replace(/\{\{ARGS\}\}/g, args.trim());
      const sys2 = await buildSystemContext(workdir, skills);
      return import_sdk2.text`
${sys2}

---

${expanded}
`;
    }
  }
  const sys = await buildSystemContext(workdir, skills);
  return import_sdk2.text`
${sys}

---

${raw}
`;
}
function statusBox(s) {
  if (s === "completed") return "x";
  if (s === "in_progress") return "~";
  return " ";
}
async function buildSystemContext(workdir, skills) {
  const memFile = (0, import_node_path3.join)(agentDir(workdir), "memory.md");
  const todosFile = (0, import_node_path3.join)(agentDir(workdir), "todos.json");
  let memory = "";
  if ((0, import_node_fs3.existsSync)(memFile)) {
    const m = (await (0, import_promises3.readFile)(memFile, "utf-8")).trim();
    if (m) memory = m;
  }
  let todos = "";
  if ((0, import_node_fs3.existsSync)(todosFile)) {
    try {
      const arr = JSON.parse(await (0, import_promises3.readFile)(todosFile, "utf-8"));
      if (Array.isArray(arr) && arr.length) {
        todos = arr.map(
          (t, i) => `${i + 1}. [${statusBox(t.status)}] ${t.description}`
        ).join("\n");
      }
    } catch {
    }
  }
  const skillIndex = skills.length ? skills.map((s) => `- ${s.name}: ${s.description}`).join("\n") : "(none)";
  return import_sdk2.text`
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
var import_sdk2, import_promises3, import_node_path3, import_node_fs3, BUNDLED_COMMANDS, BUNDLED_SKILLS;
var init_promptPreprocessor = __esm({
  "src/promptPreprocessor.ts"() {
    "use strict";
    import_sdk2 = require("@lmstudio/sdk");
    import_promises3 = require("node:fs/promises");
    import_node_path3 = require("node:path");
    import_node_fs3 = require("node:fs");
    init_configSchematics();
    init_paths();
    init_registry();
    BUNDLED_COMMANDS = (0, import_node_path3.join)(__dirname, "..", "commands");
    BUNDLED_SKILLS = (0, import_node_path3.join)(__dirname, "..", "skills");
  }
});

// src/toolsProvider.ts
async function toolsProvider(ctl) {
  const cfg = ctl.getPluginConfig(configSchematics);
  const workdir = resolveWorkdir(ctl.getWorkingDirectory(), cfg.get("workdir"));
  await ensureAgentDir(workdir);
  const apiKey = cfg.get("perplexityApiKey") || "";
  const sonarModel = cfg.get("sonarModel") || "sonar-pro";
  const enableShell = cfg.get("enableShell");
  const shellTimeoutMs = cfg.get("shellTimeoutMs") || 12e4;
  const skillsDir = cfg.get("skillsDir") || BUNDLED_SKILLS2;
  const subagentModelKey = cfg.get("subagentModel") || "";
  const tools = [];
  tools.push(
    (0, import_sdk3.tool)({
      name: "web_search",
      description: "Search the web. Uses Perplexity Search API if API key is set, otherwise DuckDuckGo. Returns ranked results.",
      parameters: {
        query: import_zod.z.string(),
        max_results: import_zod.z.number().int().min(1).max(20).optional().default(8)
      },
      implementation: async ({ query, max_results }, { status, warn, signal }) => {
        status(`Searching: ${query}`);
        try {
          if (apiKey) {
            const res2 = await fetch(`${PPLX_BASE}/search`, {
              method: "POST",
              signal,
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
              body: JSON.stringify({ query, max_results })
            });
            if (!res2.ok) return `Error: ${res2.status} ${await res2.text()}`;
            const data = await res2.json();
            return {
              source: "perplexity",
              results: (data.results || []).map((r) => ({
                title: r.title,
                url: r.url,
                snippet: r.snippet ?? r.content ?? ""
              }))
            };
          }
          const url = new URL("https://duckduckgo.com/html/");
          url.searchParams.set("q", query);
          const res = await fetch(url.toString(), { signal, headers: ddgHeaders() });
          if (!res.ok) return `Error: ${res.status}`;
          const html = await res.text();
          const links = [];
          const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
          let m;
          while ((m = re.exec(html)) && links.length < max_results) {
            const u = decodeDdg(m[1]);
            const t = stripHtml(m[2]);
            if (u && !links.some((x) => x.url === u)) links.push({ title: t, url: u });
          }
          return { source: "duckduckgo", results: links };
        } catch (e) {
          warn(e.message);
          return `Error: ${e.message}`;
        }
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "sonar_answer",
      description: "Ask Perplexity Sonar a question; returns a web-grounded answer with citations. Requires API key.",
      parameters: {
        question: import_zod.z.string(),
        recency: import_zod.z.enum(["hour", "day", "week", "month", "year"]).optional()
      },
      implementation: async ({ question, recency }, { status, signal }) => {
        if (!apiKey) return "Error: No PERPLEXITY API key configured.";
        status("Calling Sonar...");
        const body = {
          model: sonarModel,
          messages: [{ role: "user", content: question }]
        };
        if (recency) body.search_recency_filter = recency;
        const res = await fetch(`${PPLX_BASE}/chat/completions`, {
          method: "POST",
          signal,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify(body)
        });
        if (!res.ok) return `Error: ${res.status} ${await res.text()}`;
        const data = await res.json();
        return {
          answer: data.choices?.[0]?.message?.content ?? "",
          citations: data.citations ?? data.search_results ?? []
        };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "fetch_url",
      description: "Fetch a URL; HTML is stripped to text.",
      parameters: {
        url: import_zod.z.string().url(),
        max_chars: import_zod.z.number().int().min(500).max(2e5).optional().default(4e4)
      },
      implementation: async ({ url, max_chars }, { status, signal }) => {
        status(`Fetching ${url}`);
        const res = await fetch(url, { signal, headers: ddgHeaders() });
        if (!res.ok) return `Error: ${res.status} ${res.statusText}`;
        const ct = res.headers.get("content-type") || "";
        const raw = await res.text();
        const text2 = ct.includes("html") ? stripHtml(raw) : raw;
        return { url, content: text2.slice(0, max_chars), truncated: text2.length > max_chars };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "read_file",
      description: "Read a UTF-8 file from the working directory.",
      parameters: {
        path: import_zod.z.string(),
        offset: import_zod.z.number().int().min(0).optional().describe("Start line (1-based)"),
        limit: import_zod.z.number().int().min(1).max(5e4).optional()
      },
      implementation: async ({ path, offset, limit }) => {
        const p = safeJoin(workdir, path);
        if (!p) return `Error: path '${path}' escapes workdir`;
        try {
          const content = await (0, import_promises4.readFile)(p, "utf-8");
          if (!offset && !limit) return { path, content };
          const lines = content.split("\n");
          const start = Math.max(0, (offset ?? 1) - 1);
          const end = limit ? start + limit : lines.length;
          return {
            path,
            content: lines.slice(start, end).join("\n"),
            from_line: start + 1,
            to_line: Math.min(end, lines.length),
            total_lines: lines.length
          };
        } catch (e) {
          return `Error: ${e.message}`;
        }
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "write_file",
      description: "Write a file (creates parents). Overwrites.",
      parameters: { path: import_zod.z.string(), content: import_zod.z.string() },
      implementation: async ({ path, content }, { status }) => {
        const p = safeJoin(workdir, path);
        if (!p) return `Error: path escapes workdir`;
        await (0, import_promises4.mkdir)((0, import_node_path4.dirname)(p), { recursive: true });
        await (0, import_promises4.writeFile)(p, content, "utf-8");
        status(`Wrote ${path} (${content.length} bytes)`);
        return { path, bytes: content.length, ok: true };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "edit_file",
      description: "Replace `old_string` with `new_string` in a file. `old_string` must be unique unless `replace_all` is true.",
      parameters: {
        path: import_zod.z.string(),
        old_string: import_zod.z.string(),
        new_string: import_zod.z.string(),
        replace_all: import_zod.z.boolean().optional().default(false)
      },
      implementation: async ({ path, old_string, new_string, replace_all }) => {
        const p = safeJoin(workdir, path);
        if (!p) return `Error: path escapes workdir`;
        if (!(0, import_node_fs4.existsSync)(p)) return `Error: file not found: ${path}`;
        const cur = await (0, import_promises4.readFile)(p, "utf-8");
        if (replace_all) {
          const out = cur.split(old_string).join(new_string);
          if (out === cur) return "Error: old_string not found";
          await (0, import_promises4.writeFile)(p, out, "utf-8");
          return { path, replacements: cur.split(old_string).length - 1, ok: true };
        }
        const idx = cur.indexOf(old_string);
        if (idx < 0) return "Error: old_string not found";
        if (cur.indexOf(old_string, idx + 1) >= 0)
          return "Error: old_string is not unique. Pass replace_all=true or expand the snippet.";
        await (0, import_promises4.writeFile)(p, cur.slice(0, idx) + new_string + cur.slice(idx + old_string.length), "utf-8");
        return { path, ok: true };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "list_dir",
      description: "List directory contents.",
      parameters: { path: import_zod.z.string().optional().default(".") },
      implementation: async ({ path }) => {
        const p = safeJoin(workdir, path);
        if (!p) return "Error: escapes workdir";
        const entries = await (0, import_promises4.readdir)(p, { withFileTypes: true });
        return {
          path,
          entries: await Promise.all(
            entries.map(async (e) => {
              const full = (0, import_node_path4.join)(p, e.name);
              let size = 0;
              try {
                size = (await (0, import_promises4.stat)(full)).size;
              } catch {
              }
              return {
                name: e.name,
                type: e.isDirectory() ? "dir" : e.isFile() ? "file" : "other",
                size
              };
            })
          )
        };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "glob",
      description: "Match files by glob (e.g. '**/*.ts'). Returns relative paths.",
      parameters: { pattern: import_zod.z.string(), cwd: import_zod.z.string().optional() },
      implementation: async ({ pattern, cwd }, { status }) => {
        const base = safeJoin(workdir, cwd);
        if (!base) return "Error: cwd escapes workdir";
        const out = [];
        await walk(base, async (full) => {
          const rel = (0, import_node_path4.relative)(base, full);
          if (matchGlob(rel, pattern)) out.push(rel);
        });
        status(`Matched ${out.length}`);
        return { pattern, matches: out.slice(0, 1e3), count: out.length };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "grep",
      description: "Search file contents with a regex.",
      parameters: {
        pattern: import_zod.z.string(),
        path: import_zod.z.string().optional().default("."),
        glob: import_zod.z.string().optional(),
        ignore_case: import_zod.z.boolean().optional(),
        max_results: import_zod.z.number().int().min(1).max(2e3).optional().default(200)
      },
      implementation: async ({ pattern, path, glob, ignore_case, max_results }) => {
        const base = safeJoin(workdir, path);
        if (!base) return "Error: escapes workdir";
        const re = new RegExp(pattern, ignore_case ? "i" : "");
        const hits = [];
        await walk(base, async (full) => {
          const rel = (0, import_node_path4.relative)(workdir, full);
          if (glob && !matchGlob(rel, glob)) return;
          try {
            const content = await (0, import_promises4.readFile)(full, "utf-8");
            const lines = content.split("\n");
            for (let i = 0; i < lines.length && hits.length < max_results; i++) {
              if (re.test(lines[i])) hits.push({ file: rel, line: i + 1, text: lines[i].slice(0, 300) });
            }
          } catch {
          }
        });
        return { pattern, count: hits.length, hits };
      }
    })
  );
  if (enableShell) {
    tools.push(
      (0, import_sdk3.tool)({
        name: "shell_exec",
        description: "Run a shell command (bash) in workdir. Returns stdout/stderr.",
        parameters: {
          command: import_zod.z.string(),
          cwd: import_zod.z.string().optional(),
          timeout_ms: import_zod.z.number().int().optional()
        },
        implementation: async ({ command, cwd, timeout_ms }, { status, warn }) => {
          const cwdPath = safeJoin(workdir, cwd);
          if (!cwdPath) return "Error: cwd escapes workdir";
          status(`$ ${command}`);
          try {
            const { stdout, stderr } = await execAsync(command, {
              cwd: cwdPath,
              timeout: timeout_ms ?? shellTimeoutMs,
              maxBuffer: 10 * 1024 * 1024,
              shell: "/bin/bash"
            });
            return { stdout, stderr, ok: true };
          } catch (e) {
            warn(e.message);
            return { stdout: e.stdout ?? "", stderr: e.stderr ?? e.message, ok: false, code: e.code };
          }
        }
      })
    );
  }
  tools.push(
    (0, import_sdk3.tool)({
      name: "todo_write",
      description: "Create or replace the todo list. Each item: { description: string, status?: 'pending'|'in_progress'|'completed' }.",
      parameters: {
        todos: import_zod.z.array(
          import_zod.z.object({
            description: import_zod.z.string(),
            status: import_zod.z.enum(["pending", "in_progress", "completed"]).optional().default("pending")
          })
        )
      },
      implementation: async ({ todos }) => {
        const f = (0, import_node_path4.join)(agentDir(workdir), "todos.json");
        await (0, import_promises4.writeFile)(f, JSON.stringify(todos, null, 2), "utf-8");
        return { count: todos.length, ok: true };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "todo_read",
      description: "Read the current todo list.",
      parameters: {},
      implementation: async () => {
        const f = (0, import_node_path4.join)(agentDir(workdir), "todos.json");
        if (!(0, import_node_fs4.existsSync)(f)) return { todos: [] };
        try {
          return { todos: JSON.parse(await (0, import_promises4.readFile)(f, "utf-8")) };
        } catch {
          return { todos: [] };
        }
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "memory_write",
      description: "Append a durable fact to agent memory (kept across sessions in .agent/memory.md).",
      parameters: { fact: import_zod.z.string() },
      implementation: async ({ fact }) => {
        const f = (0, import_node_path4.join)(agentDir(workdir), "memory.md");
        await (0, import_promises4.appendFile)(f, `- ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}: ${fact}
`, "utf-8");
        return { ok: true };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "memory_read",
      description: "Read the agent memory.",
      parameters: {},
      implementation: async () => {
        const f = (0, import_node_path4.join)(agentDir(workdir), "memory.md");
        if (!(0, import_node_fs4.existsSync)(f)) return { memory: "" };
        return { memory: await (0, import_promises4.readFile)(f, "utf-8") };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "load_skill",
      description: "Load the full instructions for a named skill. Use the names listed in the system prompt.",
      parameters: { name: import_zod.z.string() },
      implementation: async ({ name }) => {
        const skills = await loadMdDir(skillsDir);
        const s = skills.find((x) => x.name === name);
        if (!s) return `Error: skill '${name}' not found. Available: ${skills.map((x) => x.name).join(", ")}`;
        return { name: s.name, description: s.description, instructions: s.body };
      }
    })
  );
  tools.push(
    (0, import_sdk3.tool)({
      name: "subagent",
      description: "Spawn a subagent (separate context) to handle an independent subtask. Pass a focused objective. Returns its final answer. Useful for research, large reads, or anything that would clutter main context.",
      parameters: {
        objective: import_zod.z.string(),
        max_turns: import_zod.z.number().int().min(1).max(50).optional().default(20)
      },
      implementation: async ({ objective, max_turns }, { status, warn, signal }) => {
        status("Spawning subagent...");
        try {
          const client2 = ctl.client;
          const model = subagentModelKey ? await client2.llm.model(subagentModelKey) : await client2.llm.model();
          const chat = import_sdk3.Chat.empty();
          chat.append(
            "system",
            "You are a focused subagent. Use tools to complete the objective; respond ONLY with the final answer when done."
          );
          chat.append("user", objective);
          const subTools = tools.filter(
            (t) => ["web_search", "fetch_url", "read_file", "list_dir", "glob", "grep"].includes(t.name)
          );
          let answer = "";
          await model.act(chat, subTools, {
            signal,
            maxPredictionRounds: max_turns,
            onMessage: (m) => {
              if (m.getRole?.() === "assistant") answer = m.getText?.() || answer;
            }
          });
          return { answer };
        } catch (e) {
          warn(e.message);
          return `Error: ${e.message}`;
        }
      }
    })
  );
  return tools;
}
async function walk(dir, fn) {
  try {
    const entries = await (0, import_promises4.readdir)(dir, { withFileTypes: true });
    for (const e of entries) {
      if (e.name === "node_modules" || e.name === ".git" || e.name === ".agent") continue;
      const full = (0, import_node_path4.join)(dir, e.name);
      if (e.isDirectory()) await walk(full, fn);
      else if (e.isFile()) await fn(full);
    }
  } catch {
  }
}
function matchGlob(path, pattern) {
  const re = "^" + pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\//g, "(?:.*/)?").replace(/\*\*/g, ".*").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]") + "$";
  return new RegExp(re).test(path.split("\\").join("/"));
}
function ddgHeaders() {
  return {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0 Safari/537.36",
    Accept: "text/html,*/*;q=0.8"
  };
}
function decodeDdg(href) {
  try {
    if (href.startsWith("//")) href = "https:" + href;
    const u = new URL(href);
    const real = u.searchParams.get("uddg");
    return real ? decodeURIComponent(real) : href;
  } catch {
    return null;
  }
}
function stripHtml(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<noscript[\s\S]*?<\/noscript>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
}
var import_sdk3, import_zod, import_node_child_process, import_node_util, import_promises4, import_node_path4, import_node_fs4, execAsync, PPLX_BASE, BUNDLED_SKILLS2;
var init_toolsProvider = __esm({
  "src/toolsProvider.ts"() {
    "use strict";
    import_sdk3 = require("@lmstudio/sdk");
    import_zod = require("zod");
    import_node_child_process = require("node:child_process");
    import_node_util = require("node:util");
    import_promises4 = require("node:fs/promises");
    import_node_path4 = require("node:path");
    import_node_fs4 = require("node:fs");
    init_configSchematics();
    init_paths();
    init_registry();
    execAsync = (0, import_node_util.promisify)(import_node_child_process.exec);
    PPLX_BASE = "https://api.perplexity.ai";
    BUNDLED_SKILLS2 = (0, import_node_path4.join)(__dirname, "..", "skills");
  }
});

// src/index.ts
var src_exports = {};
__export(src_exports, {
  main: () => main
});
async function main(context) {
  context.withConfigSchematics(configSchematics);
  context.withPromptPreprocessor(preprocess);
  context.withToolsProvider(toolsProvider);
}
var init_src = __esm({
  "src/index.ts"() {
    "use strict";
    init_configSchematics();
    init_promptPreprocessor();
    init_toolsProvider();
  }
});

// .lmstudio/entry.ts
var import_sdk4 = require("@lmstudio/sdk");
var clientIdentifier = process.env.LMS_PLUGIN_CLIENT_IDENTIFIER;
var clientPasskey = process.env.LMS_PLUGIN_CLIENT_PASSKEY;
var baseUrl = process.env.LMS_PLUGIN_BASE_URL;
var client = new import_sdk4.LMStudioClient({
  clientIdentifier,
  clientPasskey,
  baseUrl
});
globalThis.__LMS_PLUGIN_CONTEXT = true;
var predictionLoopHandlerSet = false;
var promptPreprocessorSet = false;
var configSchematicsSet = false;
var globalConfigSchematicsSet = false;
var toolsProviderSet = false;
var generatorSet = false;
var selfRegistrationHost = client.plugins.getSelfRegistrationHost();
var pluginContext = {
  withPredictionLoopHandler: (generate) => {
    if (predictionLoopHandlerSet) {
      throw new Error("PredictionLoopHandler already registered");
    }
    if (toolsProviderSet) {
      throw new Error("PredictionLoopHandler cannot be used with a tools provider");
    }
    predictionLoopHandlerSet = true;
    selfRegistrationHost.setPredictionLoopHandler(generate);
    return pluginContext;
  },
  withPromptPreprocessor: (preprocess2) => {
    if (promptPreprocessorSet) {
      throw new Error("PromptPreprocessor already registered");
    }
    promptPreprocessorSet = true;
    selfRegistrationHost.setPromptPreprocessor(preprocess2);
    return pluginContext;
  },
  withConfigSchematics: (configSchematics2) => {
    if (configSchematicsSet) {
      throw new Error("Config schematics already registered");
    }
    configSchematicsSet = true;
    selfRegistrationHost.setConfigSchematics(configSchematics2);
    return pluginContext;
  },
  withGlobalConfigSchematics: (globalConfigSchematics) => {
    if (globalConfigSchematicsSet) {
      throw new Error("Global config schematics already registered");
    }
    globalConfigSchematicsSet = true;
    selfRegistrationHost.setGlobalConfigSchematics(globalConfigSchematics);
    return pluginContext;
  },
  withToolsProvider: (toolsProvider2) => {
    if (toolsProviderSet) {
      throw new Error("Tools provider already registered");
    }
    if (predictionLoopHandlerSet) {
      throw new Error("Tools provider cannot be used with a predictionLoopHandler");
    }
    toolsProviderSet = true;
    selfRegistrationHost.setToolsProvider(toolsProvider2);
    return pluginContext;
  },
  withGenerator: (generator) => {
    if (generatorSet) {
      throw new Error("Generator already registered");
    }
    generatorSet = true;
    selfRegistrationHost.setGenerator(generator);
    return pluginContext;
  }
};
Promise.resolve().then(() => (init_src(), src_exports)).then(async (module2) => {
  return await module2.main(pluginContext);
}).then(() => {
  selfRegistrationHost.initCompleted();
}).catch((error) => {
  console.error("Failed to execute the main function of the plugin.");
  console.error(error);
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL2NvbmZpZ1NjaGVtYXRpY3MudHMiLCAiLi4vc3JjL3BhdGhzLnRzIiwgIi4uL3NyYy9yZWdpc3RyeS50cyIsICIuLi9zcmMvcHJvbXB0UHJlcHJvY2Vzc29yLnRzIiwgIi4uL3NyYy90b29sc1Byb3ZpZGVyLnRzIiwgIi4uL3NyYy9pbmRleC50cyIsICJlbnRyeS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiaW1wb3J0IHsgY3JlYXRlQ29uZmlnU2NoZW1hdGljcyB9IGZyb20gXCJAbG1zdHVkaW8vc2RrXCI7XG5cbmV4cG9ydCBjb25zdCBjb25maWdTY2hlbWF0aWNzID0gY3JlYXRlQ29uZmlnU2NoZW1hdGljcygpXG4gIC5maWVsZChcbiAgICBcIndvcmtkaXJcIixcbiAgICBcInN0cmluZ1wiLFxuICAgIHtcbiAgICAgIGRpc3BsYXlOYW1lOiBcIldvcmtpbmcgZGlyZWN0b3J5XCIsXG4gICAgICBoaW50OiBcIkFic29sdXRlIHBhdGguIEVtcHR5ID0gcGx1Z2luIHdvcmtpbmcgZGlyLiBDb21wdXRlciB0b29scyBhcmUgc2FuZGJveGVkIGhlcmUuXCIsXG4gICAgfSxcbiAgICBcIlwiLFxuICApXG4gIC5maWVsZChcbiAgICBcInBlcnBsZXhpdHlBcGlLZXlcIixcbiAgICBcInN0cmluZ1wiLFxuICAgIHtcbiAgICAgIGRpc3BsYXlOYW1lOiBcIlBlcnBsZXhpdHkgQVBJIEtleSAob3B0aW9uYWwpXCIsXG4gICAgICBoaW50OiBcIklmIHNldCwgd2ViX3NlYXJjaCB1c2VzIFBlcnBsZXhpdHkgU29uYXIuIE90aGVyd2lzZSB1c2VzIER1Y2tEdWNrR28gKG5vIGtleSkuXCIsXG4gICAgICBpc1Byb3RlY3RlZDogdHJ1ZSxcbiAgICB9LFxuICAgIFwiXCIsXG4gIClcbiAgLmZpZWxkKFxuICAgIFwic29uYXJNb2RlbFwiLFxuICAgIFwic3RyaW5nXCIsXG4gICAgeyBkaXNwbGF5TmFtZTogXCJTb25hciBtb2RlbFwiLCBoaW50OiBcInNvbmFyIHwgc29uYXItcHJvIHwgc29uYXItcmVhc29uaW5nLXByb1wiIH0sXG4gICAgXCJzb25hci1wcm9cIixcbiAgKVxuICAuZmllbGQoXG4gICAgXCJza2lsbHNEaXJcIixcbiAgICBcInN0cmluZ1wiLFxuICAgIHtcbiAgICAgIGRpc3BsYXlOYW1lOiBcIlNraWxscyBkaXJlY3RvcnlcIixcbiAgICAgIGhpbnQ6IFwiRm9sZGVyIHdpdGggc2tpbGwgLm1kIGZpbGVzLiBFbXB0eSA9IHVzZSBidW5kbGVkIHNraWxscy8gZm9sZGVyLlwiLFxuICAgIH0sXG4gICAgXCJcIixcbiAgKVxuICAuZmllbGQoXG4gICAgXCJjb21tYW5kc0RpclwiLFxuICAgIFwic3RyaW5nXCIsXG4gICAge1xuICAgICAgZGlzcGxheU5hbWU6IFwiQ29tbWFuZHMgZGlyZWN0b3J5XCIsXG4gICAgICBoaW50OiBcIkZvbGRlciB3aXRoIHNsYXNoIGNvbW1hbmQgLm1kIGZpbGVzLiBFbXB0eSA9IHVzZSBidW5kbGVkIGNvbW1hbmRzLyBmb2xkZXIuXCIsXG4gICAgfSxcbiAgICBcIlwiLFxuICApXG4gIC5maWVsZChcbiAgICBcImVuYWJsZVNoZWxsXCIsXG4gICAgXCJib29sZWFuXCIsXG4gICAgeyBkaXNwbGF5TmFtZTogXCJFbmFibGUgc2hlbGxfZXhlY1wiLCBoaW50OiBcIkRpc2FibGUgZm9yIHNhZmVyIHNhbmRib3guXCIgfSxcbiAgICB0cnVlLFxuICApXG4gIC5maWVsZChcbiAgICBcInNoZWxsVGltZW91dE1zXCIsXG4gICAgXCJudW1lcmljXCIsXG4gICAgeyBkaXNwbGF5TmFtZTogXCJTaGVsbCB0aW1lb3V0IChtcylcIiwgbWluOiAxMDAwLCBtYXg6IDYwMDAwMCwgaW50OiB0cnVlIH0sXG4gICAgMTIwMDAwLFxuICApXG4gIC5maWVsZChcbiAgICBcInN1YmFnZW50TW9kZWxcIixcbiAgICBcInN0cmluZ1wiLFxuICAgIHtcbiAgICAgIGRpc3BsYXlOYW1lOiBcIlN1YmFnZW50IG1vZGVsIGtleVwiLFxuICAgICAgaGludDogXCJFbXB0eSA9IGN1cnJlbnQgbW9kZWwuIFVzZSBhIG1vZGVsIGlkZW50aWZpZXIgZnJvbSBgbG1zIGxzYC5cIixcbiAgICB9LFxuICAgIFwiXCIsXG4gIClcbiAgLmJ1aWxkKCk7XG4iLCAiaW1wb3J0IHsgcmVzb2x2ZSwgaXNBYnNvbHV0ZSwgcmVsYXRpdmUsIGpvaW4gfSBmcm9tIFwibm9kZTpwYXRoXCI7XG5pbXBvcnQgeyBta2RpciB9IGZyb20gXCJub2RlOmZzL3Byb21pc2VzXCI7XG5pbXBvcnQgeyBleGlzdHNTeW5jIH0gZnJvbSBcIm5vZGU6ZnNcIjtcblxuZXhwb3J0IGZ1bmN0aW9uIHJlc29sdmVXb3JrZGlyKHBsdWdpbkN3ZDogc3RyaW5nLCBjb25maWd1cmVkOiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gY29uZmlndXJlZCAmJiBjb25maWd1cmVkLnRyaW0oKSA/IGNvbmZpZ3VyZWQgOiBwbHVnaW5Dd2Q7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzYWZlSm9pbihiYXNlOiBzdHJpbmcsIHN1Yj86IHN0cmluZyk6IHN0cmluZyB8IG51bGwge1xuICBjb25zdCB0YXJnZXQgPSBzdWIgPyAoaXNBYnNvbHV0ZShzdWIpID8gc3ViIDogcmVzb2x2ZShiYXNlLCBzdWIpKSA6IGJhc2U7XG4gIGNvbnN0IHJlbCA9IHJlbGF0aXZlKGJhc2UsIHRhcmdldCk7XG4gIGlmIChyZWwuc3RhcnRzV2l0aChcIi4uXCIpIHx8IGlzQWJzb2x1dGUocmVsKSkgcmV0dXJuIG51bGw7XG4gIHJldHVybiB0YXJnZXQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhZ2VudERpcih3b3JrZGlyOiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gam9pbih3b3JrZGlyLCBcIi5hZ2VudFwiKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGVuc3VyZUFnZW50RGlyKHdvcmtkaXI6IHN0cmluZyk6IFByb21pc2U8c3RyaW5nPiB7XG4gIGNvbnN0IGRpciA9IGFnZW50RGlyKHdvcmtkaXIpO1xuICBpZiAoIWV4aXN0c1N5bmMoZGlyKSkgYXdhaXQgbWtkaXIoZGlyLCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcbiAgcmV0dXJuIGRpcjtcbn1cbiIsICIvLyBMb2FkcyBzbGFzaC1jb21tYW5kcyBhbmQgc2tpbGxzIGZyb20gZGlzayAobWFya2Rvd24gZmlsZXMgd2l0aCBvcHRpb25hbCBZQU1MIGZyb250bWF0dGVyKS5cbmltcG9ydCB7IHJlYWRkaXIsIHJlYWRGaWxlIH0gZnJvbSBcIm5vZGU6ZnMvcHJvbWlzZXNcIjtcbmltcG9ydCB7IGpvaW4sIGJhc2VuYW1lLCBleHRuYW1lIH0gZnJvbSBcIm5vZGU6cGF0aFwiO1xuaW1wb3J0IHsgZXhpc3RzU3luYyB9IGZyb20gXCJub2RlOmZzXCI7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWRFbnRyeSB7XG4gIG5hbWU6IHN0cmluZztcbiAgZGVzY3JpcHRpb246IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xuICBmcm9udG1hdHRlcjogUmVjb3JkPHN0cmluZywgc3RyaW5nPjtcbiAgcGF0aDogc3RyaW5nO1xufVxuXG5mdW5jdGlvbiBwYXJzZUZyb250bWF0dGVyKHNyYzogc3RyaW5nKTogeyBmbTogUmVjb3JkPHN0cmluZywgc3RyaW5nPjsgYm9keTogc3RyaW5nIH0ge1xuICBpZiAoIXNyYy5zdGFydHNXaXRoKFwiLS0tXCIpKSByZXR1cm4geyBmbToge30sIGJvZHk6IHNyYyB9O1xuICBjb25zdCBlbmQgPSBzcmMuaW5kZXhPZihcIlxcbi0tLVwiLCAzKTtcbiAgaWYgKGVuZCA8IDApIHJldHVybiB7IGZtOiB7fSwgYm9keTogc3JjIH07XG4gIGNvbnN0IGhlYWQgPSBzcmMuc2xpY2UoMywgZW5kKS50cmltKCk7XG4gIGNvbnN0IGJvZHkgPSBzcmMuc2xpY2UoZW5kICsgNCkucmVwbGFjZSgvXlxccypcXG4vLCBcIlwiKTtcbiAgY29uc3QgZm06IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fTtcbiAgZm9yIChjb25zdCBsaW5lIG9mIGhlYWQuc3BsaXQoXCJcXG5cIikpIHtcbiAgICBjb25zdCBtID0gbGluZS5tYXRjaCgvXihbQS1aYS16MC05Xy1dKylcXHMqOlxccyooLiopJC8pO1xuICAgIGlmIChtKSBmbVttWzFdXSA9IG1bMl0ucmVwbGFjZSgvXltcIiddfFtcIiddJC9nLCBcIlwiKS50cmltKCk7XG4gIH1cbiAgcmV0dXJuIHsgZm0sIGJvZHkgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRNZERpcihkaXI6IHN0cmluZyk6IFByb21pc2U8TWRFbnRyeVtdPiB7XG4gIGlmICghZXhpc3RzU3luYyhkaXIpKSByZXR1cm4gW107XG4gIGNvbnN0IGVudHJpZXMgPSBhd2FpdCByZWFkZGlyKGRpciwgeyB3aXRoRmlsZVR5cGVzOiB0cnVlIH0pO1xuICBjb25zdCBvdXQ6IE1kRW50cnlbXSA9IFtdO1xuICBmb3IgKGNvbnN0IGUgb2YgZW50cmllcykge1xuICAgIGlmICghZS5pc0ZpbGUoKSB8fCBleHRuYW1lKGUubmFtZSkgIT09IFwiLm1kXCIpIGNvbnRpbnVlO1xuICAgIGNvbnN0IHBhdGggPSBqb2luKGRpciwgZS5uYW1lKTtcbiAgICBjb25zdCByYXcgPSBhd2FpdCByZWFkRmlsZShwYXRoLCBcInV0Zi04XCIpO1xuICAgIGNvbnN0IHsgZm0sIGJvZHkgfSA9IHBhcnNlRnJvbnRtYXR0ZXIocmF3KTtcbiAgICBjb25zdCBuYW1lID0gZm0ubmFtZSB8fCBiYXNlbmFtZShlLm5hbWUsIFwiLm1kXCIpO1xuICAgIGNvbnN0IGRlc2NyaXB0aW9uID0gZm0uZGVzY3JpcHRpb24gfHwgZmlyc3RMaW5lKGJvZHkpIHx8IFwiXCI7XG4gICAgb3V0LnB1c2goeyBuYW1lLCBkZXNjcmlwdGlvbiwgYm9keSwgZnJvbnRtYXR0ZXI6IGZtLCBwYXRoIH0pO1xuICB9XG4gIHJldHVybiBvdXQuc29ydCgoYSwgYikgPT4gYS5uYW1lLmxvY2FsZUNvbXBhcmUoYi5uYW1lKSk7XG59XG5cbmZ1bmN0aW9uIGZpcnN0TGluZShzOiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCBsaW5lID0gcy5zcGxpdChcIlxcblwiKS5maW5kKChsKSA9PiBsLnRyaW0oKS5sZW5ndGggPiAwKSB8fCBcIlwiO1xuICByZXR1cm4gbGluZS5yZXBsYWNlKC9eIytcXHMqLywgXCJcIikudHJpbSgpO1xufVxuIiwgImltcG9ydCB7XG4gIHRleHQsXG4gIHR5cGUgUHJvbXB0UHJlcHJvY2Vzc29yQ29udHJvbGxlcixcbiAgdHlwZSBDaGF0TWVzc2FnZSxcbn0gZnJvbSBcIkBsbXN0dWRpby9zZGtcIjtcbmltcG9ydCB7IHJlYWRGaWxlIH0gZnJvbSBcIm5vZGU6ZnMvcHJvbWlzZXNcIjtcbmltcG9ydCB7IGpvaW4gfSBmcm9tIFwibm9kZTpwYXRoXCI7XG5pbXBvcnQgeyBleGlzdHNTeW5jIH0gZnJvbSBcIm5vZGU6ZnNcIjtcbmltcG9ydCB7IGNvbmZpZ1NjaGVtYXRpY3MgfSBmcm9tIFwiLi9jb25maWdTY2hlbWF0aWNzXCI7XG5pbXBvcnQgeyByZXNvbHZlV29ya2RpciwgZW5zdXJlQWdlbnREaXIsIGFnZW50RGlyIH0gZnJvbSBcIi4vcGF0aHNcIjtcbmltcG9ydCB7IGxvYWRNZERpciB9IGZyb20gXCIuL3JlZ2lzdHJ5XCI7XG5cbmNvbnN0IEJVTkRMRURfQ09NTUFORFMgPSBqb2luKF9fZGlybmFtZSwgXCIuLlwiLCBcImNvbW1hbmRzXCIpO1xuY29uc3QgQlVORExFRF9TS0lMTFMgPSBqb2luKF9fZGlybmFtZSwgXCIuLlwiLCBcInNraWxsc1wiKTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHByZXByb2Nlc3MoXG4gIGN0bDogUHJvbXB0UHJlcHJvY2Vzc29yQ29udHJvbGxlcixcbiAgdXNlck1lc3NhZ2U6IENoYXRNZXNzYWdlLFxuKSB7XG4gIGNvbnN0IGNmZyA9IGN0bC5nZXRQbHVnaW5Db25maWcoY29uZmlnU2NoZW1hdGljcyk7XG4gIGNvbnN0IHdvcmtkaXIgPSByZXNvbHZlV29ya2RpcihjdGwuZ2V0V29ya2luZ0RpcmVjdG9yeSgpLCBjZmcuZ2V0KFwid29ya2RpclwiKSBhcyBzdHJpbmcpO1xuICBhd2FpdCBlbnN1cmVBZ2VudERpcih3b3JrZGlyKTtcblxuICBjb25zdCBjbWREaXIgPSAoY2ZnLmdldChcImNvbW1hbmRzRGlyXCIpIGFzIHN0cmluZykgfHwgQlVORExFRF9DT01NQU5EUztcbiAgY29uc3Qgc2tpbGxEaXIgPSAoY2ZnLmdldChcInNraWxsc0RpclwiKSBhcyBzdHJpbmcpIHx8IEJVTkRMRURfU0tJTExTO1xuICBjb25zdCBjb21tYW5kcyA9IGF3YWl0IGxvYWRNZERpcihjbWREaXIpO1xuICBjb25zdCBza2lsbHMgPSBhd2FpdCBsb2FkTWREaXIoc2tpbGxEaXIpO1xuXG4gIGNvbnN0IHJhdyA9IHVzZXJNZXNzYWdlLmdldFRleHQoKTtcblxuICAvLyAtLS0tIC9oZWxwIC0tLS1cbiAgaWYgKC9eXFxzKlxcL2hlbHBcXGIvLnRlc3QocmF3KSkge1xuICAgIGNvbnN0IGxpc3QgPSBbXG4gICAgICBcIiMjIFNsYXNoIGNvbW1hbmRzXCIsXG4gICAgICAuLi5jb21tYW5kcy5tYXAoKGMpID0+IGAtIFxcYC8ke2MubmFtZX1cXGAgXHUyMDE0ICR7Yy5kZXNjcmlwdGlvbn1gKSxcbiAgICAgIFwiXCIsXG4gICAgICBcIiMjIEJ1aWx0LWluXCIsXG4gICAgICBcIi0gYC9oZWxwYCBcdTIwMTQgdGhpcyBoZWxwXCIsXG4gICAgICBcIi0gYC9za2lsbHNgIFx1MjAxNCBsaXN0IGF2YWlsYWJsZSBza2lsbHNcIixcbiAgICAgIFwiLSBgL21lbW9yeWAgXHUyMDE0IHZpZXcgYWdlbnQgbWVtb3J5XCIsXG4gICAgICBcIi0gYC9jbGVhci1tZW1vcnlgIFx1MjAxNCB3aXBlIGFnZW50IG1lbW9yeVwiLFxuICAgICAgXCItIGAvdG9kb3NgIFx1MjAxNCB2aWV3IGN1cnJlbnQgdG9kbyBsaXN0XCIsXG4gICAgICBcIlwiLFxuICAgICAgXCIjIyBUb29scyBhdmFpbGFibGUgdG8gbW9kZWxcIixcbiAgICAgIFwiYHdlYl9zZWFyY2hgLCBgZmV0Y2hfdXJsYCwgYHNvbmFyX2Fuc3dlcmAsIGByZWFkX2ZpbGVgLCBgd3JpdGVfZmlsZWAsIGBlZGl0X2ZpbGVgLCBgbGlzdF9kaXJgLCBgZ2xvYmAsIGBncmVwYCwgYHNoZWxsX2V4ZWNgLCBgdG9kb193cml0ZWAsIGB0b2RvX3JlYWRgLCBgbWVtb3J5X3JlYWRgLCBgbWVtb3J5X3dyaXRlYCwgYGxvYWRfc2tpbGxgLCBgc3ViYWdlbnRgXCIsXG4gICAgXS5qb2luKFwiXFxuXCIpO1xuICAgIHJldHVybiBsaXN0O1xuICB9XG5cbiAgaWYgKC9eXFxzKlxcL3NraWxsc1xcYi8udGVzdChyYXcpKSB7XG4gICAgaWYgKCFza2lsbHMubGVuZ3RoKSByZXR1cm4gXCJObyBza2lsbHMgZm91bmQgaW4gXCIgKyBza2lsbERpcjtcbiAgICByZXR1cm4gW1wiIyMgU2tpbGxzXCIsIC4uLnNraWxscy5tYXAoKHMpID0+IGAtICoqJHtzLm5hbWV9KiogXHUyMDE0ICR7cy5kZXNjcmlwdGlvbn1gKV0uam9pbihcIlxcblwiKTtcbiAgfVxuXG4gIGlmICgvXlxccypcXC9tZW1vcnlcXGIvLnRlc3QocmF3KSkge1xuICAgIGNvbnN0IGYgPSBqb2luKGFnZW50RGlyKHdvcmtkaXIpLCBcIm1lbW9yeS5tZFwiKTtcbiAgICBpZiAoIWV4aXN0c1N5bmMoZikpIHJldHVybiBcIk1lbW9yeSBpcyBlbXB0eS5cIjtcbiAgICByZXR1cm4gXCIjIyBNZW1vcnlcXG5cXG5cIiArIChhd2FpdCByZWFkRmlsZShmLCBcInV0Zi04XCIpKTtcbiAgfVxuXG4gIGlmICgvXlxccypcXC9jbGVhci1tZW1vcnlcXGIvLnRlc3QocmF3KSkge1xuICAgIGNvbnN0IGYgPSBqb2luKGFnZW50RGlyKHdvcmtkaXIpLCBcIm1lbW9yeS5tZFwiKTtcbiAgICBpZiAoZXhpc3RzU3luYyhmKSkgYXdhaXQgKGF3YWl0IGltcG9ydChcIm5vZGU6ZnMvcHJvbWlzZXNcIikpLndyaXRlRmlsZShmLCBcIlwiLCBcInV0Zi04XCIpO1xuICAgIHJldHVybiBcIk1lbW9yeSBjbGVhcmVkLlwiO1xuICB9XG5cbiAgaWYgKC9eXFxzKlxcL3RvZG9zXFxiLy50ZXN0KHJhdykpIHtcbiAgICBjb25zdCBmID0gam9pbihhZ2VudERpcih3b3JrZGlyKSwgXCJ0b2Rvcy5qc29uXCIpO1xuICAgIGlmICghZXhpc3RzU3luYyhmKSkgcmV0dXJuIFwiTm8gdG9kb3MuXCI7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHRvZG9zID0gSlNPTi5wYXJzZShhd2FpdCByZWFkRmlsZShmLCBcInV0Zi04XCIpKTtcbiAgICAgIGlmICghQXJyYXkuaXNBcnJheSh0b2RvcykgfHwgIXRvZG9zLmxlbmd0aCkgcmV0dXJuIFwiTm8gdG9kb3MuXCI7XG4gICAgICByZXR1cm4gW1xuICAgICAgICBcIiMjIFRvZG9zXCIsXG4gICAgICAgIC4uLnRvZG9zLm1hcChcbiAgICAgICAgICAodDogYW55LCBpOiBudW1iZXIpID0+XG4gICAgICAgICAgICBgJHtpICsgMX0uIFske3N0YXR1c0JveCh0LnN0YXR1cyl9XSAke3QuZGVzY3JpcHRpb259YCxcbiAgICAgICAgKSxcbiAgICAgIF0uam9pbihcIlxcblwiKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBcIkNvdWxkIG5vdCByZWFkIHRvZG9zLlwiO1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLS0gLzxjb21tYW5kPiAuLi4gLS0tLVxuICBjb25zdCBzbGFzaCA9IHJhdy5tYXRjaCgvXlxccypcXC8oW2EtekEtWjAtOV8tXSspXFxiXFxzKihbXFxzXFxTXSopJC8pO1xuICBpZiAoc2xhc2gpIHtcbiAgICBjb25zdCBbLCBuYW1lLCBhcmdzXSA9IHNsYXNoO1xuICAgIGNvbnN0IGNtZCA9IGNvbW1hbmRzLmZpbmQoKGMpID0+IGMubmFtZSA9PT0gbmFtZSk7XG4gICAgaWYgKGNtZCkge1xuICAgICAgY29uc3QgZXhwYW5kZWQgPSBjbWQuYm9keS5yZXBsYWNlKC9cXHtcXHtBUkdTXFx9XFx9L2csIGFyZ3MudHJpbSgpKTtcbiAgICAgIGNvbnN0IHN5cyA9IGF3YWl0IGJ1aWxkU3lzdGVtQ29udGV4dCh3b3JrZGlyLCBza2lsbHMpO1xuICAgICAgcmV0dXJuIHRleHRgXG4ke3N5c31cblxuLS0tXG5cbiR7ZXhwYW5kZWR9XG5gO1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLS0gQXV0by1yb3V0ZTogcHJlcGVuZCBzeXN0ZW0gY29udGV4dCAoc2tpbGxzIGluZGV4LCBtZW1vcnkgc25pcHBldCwgdG9kb3MpIC0tLS1cbiAgY29uc3Qgc3lzID0gYXdhaXQgYnVpbGRTeXN0ZW1Db250ZXh0KHdvcmtkaXIsIHNraWxscyk7XG4gIHJldHVybiB0ZXh0YFxuJHtzeXN9XG5cbi0tLVxuXG4ke3Jhd31cbmA7XG59XG5cbmZ1bmN0aW9uIHN0YXR1c0JveChzOiBzdHJpbmcpIHtcbiAgaWYgKHMgPT09IFwiY29tcGxldGVkXCIpIHJldHVybiBcInhcIjtcbiAgaWYgKHMgPT09IFwiaW5fcHJvZ3Jlc3NcIikgcmV0dXJuIFwiflwiO1xuICByZXR1cm4gXCIgXCI7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJ1aWxkU3lzdGVtQ29udGV4dCh3b3JrZGlyOiBzdHJpbmcsIHNraWxsczogeyBuYW1lOiBzdHJpbmc7IGRlc2NyaXB0aW9uOiBzdHJpbmcgfVtdKSB7XG4gIGNvbnN0IG1lbUZpbGUgPSBqb2luKGFnZW50RGlyKHdvcmtkaXIpLCBcIm1lbW9yeS5tZFwiKTtcbiAgY29uc3QgdG9kb3NGaWxlID0gam9pbihhZ2VudERpcih3b3JrZGlyKSwgXCJ0b2Rvcy5qc29uXCIpO1xuXG4gIGxldCBtZW1vcnkgPSBcIlwiO1xuICBpZiAoZXhpc3RzU3luYyhtZW1GaWxlKSkge1xuICAgIGNvbnN0IG0gPSAoYXdhaXQgcmVhZEZpbGUobWVtRmlsZSwgXCJ1dGYtOFwiKSkudHJpbSgpO1xuICAgIGlmIChtKSBtZW1vcnkgPSBtO1xuICB9XG5cbiAgbGV0IHRvZG9zID0gXCJcIjtcbiAgaWYgKGV4aXN0c1N5bmModG9kb3NGaWxlKSkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBhcnIgPSBKU09OLnBhcnNlKGF3YWl0IHJlYWRGaWxlKHRvZG9zRmlsZSwgXCJ1dGYtOFwiKSk7XG4gICAgICBpZiAoQXJyYXkuaXNBcnJheShhcnIpICYmIGFyci5sZW5ndGgpIHtcbiAgICAgICAgdG9kb3MgPSBhcnJcbiAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgKHQ6IGFueSwgaTogbnVtYmVyKSA9PlxuICAgICAgICAgICAgICBgJHtpICsgMX0uIFske3N0YXR1c0JveCh0LnN0YXR1cyl9XSAke3QuZGVzY3JpcHRpb259YCxcbiAgICAgICAgICApXG4gICAgICAgICAgLmpvaW4oXCJcXG5cIik7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7fVxuICB9XG5cbiAgY29uc3Qgc2tpbGxJbmRleCA9IHNraWxscy5sZW5ndGhcbiAgICA/IHNraWxscy5tYXAoKHMpID0+IGAtICR7cy5uYW1lfTogJHtzLmRlc2NyaXB0aW9ufWApLmpvaW4oXCJcXG5cIilcbiAgICA6IFwiKG5vbmUpXCI7XG5cbiAgcmV0dXJuIHRleHRgXG5Zb3UgYXJlIGFuIGF1dG9ub21vdXMgY29kaW5nICYgcmVzZWFyY2ggYWdlbnQgcnVubmluZyBpbnNpZGUgTE0gU3R1ZGlvIChDbGF1ZGUgQ29kZSAvIFBlcnBsZXhpdHkgQ29tcHV0ZXIgc3R5bGUpLlxuV29ya2luZyBkaXJlY3Rvcnk6ICR7d29ya2Rpcn1cblxuIyBPcGVyYXRpbmcgcHJpbmNpcGxlc1xuLSBQbGFuIGJlZm9yZSBhY3RpbmcuIEZvciBub24tdHJpdmlhbCB0YXNrcywgY2FsbCBcXGB0b2RvX3dyaXRlXFxgIGZpcnN0IHdpdGggYSBjaGVja2xpc3QsIHRoZW4gdXBkYXRlIHN0YXR1c2VzIGFzIHlvdSBnby5cbi0gVXNlIFxcYGxvYWRfc2tpbGxcXGAgdG8gZmV0Y2ggZGV0YWlsZWQgaW5zdHJ1Y3Rpb25zIGJlZm9yZSBleGVjdXRpbmcgYSBkb21haW4tc3BlY2lmaWMgdGFzay5cbi0gUHJlZmVyIFxcYGdyZXBcXGAvXFxgZ2xvYlxcYCBvdmVyIHJlYWRpbmcgd2hvbGUgZmlsZXMuIFVzZSBcXGBzaGVsbF9leGVjXFxgIGZvciBidWlsZHMsIHRlc3RzLCBnaXQsIHBhY2thZ2UgbWFuYWdlcnMuXG4tIFVzZSBcXGB3ZWJfc2VhcmNoXFxgICsgXFxgZmV0Y2hfdXJsXFxgIChvciBcXGBzb25hcl9hbnN3ZXJcXGApIGZvciBhbnkgZmFjdHVhbCBjbGFpbSBwYXN0IHlvdXIgdHJhaW5pbmcgY3V0b2ZmLlxuLSBGb3IgaW5kZXBlbmRlbnQgb3IgZXhwZW5zaXZlIHN1YnRhc2tzLCBkZWxlZ2F0ZSB2aWEgXFxgc3ViYWdlbnRcXGAgdG8ga2VlcCBtYWluIGNvbnRleHQgY2xlYW4uXG4tIFBlcnNpc3QgZHVyYWJsZSBmYWN0cyBhYm91dCB0aGUgcHJvamVjdC91c2VyIHdpdGggXFxgbWVtb3J5X3dyaXRlXFxgLiBSZWFkIG9uIGRlbWFuZCB3aXRoIFxcYG1lbW9yeV9yZWFkXFxgLlxuLSBOZXZlciBmYWJyaWNhdGUgZmlsZSBjb250ZW50cyBvciBjb21tYW5kIG91dHB1dC4gSWYgdW5zdXJlLCBydW4gYSB0b29sIHRvIHZlcmlmeS5cblxuIyBBdmFpbGFibGUgc2tpbGxzIChjYWxsIFxcYGxvYWRfc2tpbGxcXGAgd2l0aCBuYW1lIHRvIHJlYWQpXG4ke3NraWxsSW5kZXh9XG5cbiMgQ3VycmVudCBtZW1vcnlcbiR7bWVtb3J5IHx8IFwiKGVtcHR5KVwifVxuXG4jIEN1cnJlbnQgdG9kb3NcbiR7dG9kb3MgfHwgXCIobm9uZSlcIn1cbmA7XG59XG4iLCAiaW1wb3J0IHtcbiAgdG9vbCxcbiAgVG9vbCxcbiAgVG9vbHNQcm92aWRlckNvbnRyb2xsZXIsXG4gIENoYXQsXG59IGZyb20gXCJAbG1zdHVkaW8vc2RrXCI7XG5pbXBvcnQgeyB6IH0gZnJvbSBcInpvZFwiO1xuaW1wb3J0IHsgZXhlYyB9IGZyb20gXCJub2RlOmNoaWxkX3Byb2Nlc3NcIjtcbmltcG9ydCB7IHByb21pc2lmeSB9IGZyb20gXCJub2RlOnV0aWxcIjtcbmltcG9ydCB7IHJlYWRGaWxlLCB3cml0ZUZpbGUsIG1rZGlyLCByZWFkZGlyLCBzdGF0LCBhcHBlbmRGaWxlIH0gZnJvbSBcIm5vZGU6ZnMvcHJvbWlzZXNcIjtcbmltcG9ydCB7IGpvaW4sIGRpcm5hbWUsIHJlbGF0aXZlIH0gZnJvbSBcIm5vZGU6cGF0aFwiO1xuaW1wb3J0IHsgZXhpc3RzU3luYyB9IGZyb20gXCJub2RlOmZzXCI7XG5pbXBvcnQgeyBjb25maWdTY2hlbWF0aWNzIH0gZnJvbSBcIi4vY29uZmlnU2NoZW1hdGljc1wiO1xuaW1wb3J0IHsgcmVzb2x2ZVdvcmtkaXIsIHNhZmVKb2luLCBlbnN1cmVBZ2VudERpciwgYWdlbnREaXIgfSBmcm9tIFwiLi9wYXRoc1wiO1xuaW1wb3J0IHsgbG9hZE1kRGlyIH0gZnJvbSBcIi4vcmVnaXN0cnlcIjtcblxuY29uc3QgZXhlY0FzeW5jID0gcHJvbWlzaWZ5KGV4ZWMpO1xuY29uc3QgUFBMWF9CQVNFID0gXCJodHRwczovL2FwaS5wZXJwbGV4aXR5LmFpXCI7XG5jb25zdCBCVU5ETEVEX1NLSUxMUyA9IGpvaW4oX19kaXJuYW1lLCBcIi4uXCIsIFwic2tpbGxzXCIpO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gdG9vbHNQcm92aWRlcihjdGw6IFRvb2xzUHJvdmlkZXJDb250cm9sbGVyKTogUHJvbWlzZTxUb29sW10+IHtcbiAgY29uc3QgY2ZnID0gY3RsLmdldFBsdWdpbkNvbmZpZyhjb25maWdTY2hlbWF0aWNzKTtcbiAgY29uc3Qgd29ya2RpciA9IHJlc29sdmVXb3JrZGlyKGN0bC5nZXRXb3JraW5nRGlyZWN0b3J5KCksIGNmZy5nZXQoXCJ3b3JrZGlyXCIpIGFzIHN0cmluZyk7XG4gIGF3YWl0IGVuc3VyZUFnZW50RGlyKHdvcmtkaXIpO1xuXG4gIGNvbnN0IGFwaUtleSA9IChjZmcuZ2V0KFwicGVycGxleGl0eUFwaUtleVwiKSBhcyBzdHJpbmcpIHx8IFwiXCI7XG4gIGNvbnN0IHNvbmFyTW9kZWwgPSAoY2ZnLmdldChcInNvbmFyTW9kZWxcIikgYXMgc3RyaW5nKSB8fCBcInNvbmFyLXByb1wiO1xuICBjb25zdCBlbmFibGVTaGVsbCA9IGNmZy5nZXQoXCJlbmFibGVTaGVsbFwiKSBhcyBib29sZWFuO1xuICBjb25zdCBzaGVsbFRpbWVvdXRNcyA9IChjZmcuZ2V0KFwic2hlbGxUaW1lb3V0TXNcIikgYXMgbnVtYmVyKSB8fCAxMjAwMDA7XG4gIGNvbnN0IHNraWxsc0RpciA9IChjZmcuZ2V0KFwic2tpbGxzRGlyXCIpIGFzIHN0cmluZykgfHwgQlVORExFRF9TS0lMTFM7XG4gIGNvbnN0IHN1YmFnZW50TW9kZWxLZXkgPSAoY2ZnLmdldChcInN1YmFnZW50TW9kZWxcIikgYXMgc3RyaW5nKSB8fCBcIlwiO1xuXG4gIGNvbnN0IHRvb2xzOiBUb29sW10gPSBbXTtcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gV0VCXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB0b29scy5wdXNoKFxuICAgIHRvb2woe1xuICAgICAgbmFtZTogXCJ3ZWJfc2VhcmNoXCIsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgXCJTZWFyY2ggdGhlIHdlYi4gVXNlcyBQZXJwbGV4aXR5IFNlYXJjaCBBUEkgaWYgQVBJIGtleSBpcyBzZXQsIG90aGVyd2lzZSBEdWNrRHVja0dvLiBSZXR1cm5zIHJhbmtlZCByZXN1bHRzLlwiLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICBxdWVyeTogei5zdHJpbmcoKSxcbiAgICAgICAgbWF4X3Jlc3VsdHM6IHoubnVtYmVyKCkuaW50KCkubWluKDEpLm1heCgyMCkub3B0aW9uYWwoKS5kZWZhdWx0KDgpLFxuICAgICAgfSxcbiAgICAgIGltcGxlbWVudGF0aW9uOiBhc3luYyAoeyBxdWVyeSwgbWF4X3Jlc3VsdHMgfSwgeyBzdGF0dXMsIHdhcm4sIHNpZ25hbCB9KSA9PiB7XG4gICAgICAgIHN0YXR1cyhgU2VhcmNoaW5nOiAke3F1ZXJ5fWApO1xuICAgICAgICB0cnkge1xuICAgICAgICAgIGlmIChhcGlLZXkpIHtcbiAgICAgICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKGAke1BQTFhfQkFTRX0vc2VhcmNoYCwge1xuICAgICAgICAgICAgICBtZXRob2Q6IFwiUE9TVFwiLFxuICAgICAgICAgICAgICBzaWduYWwsXG4gICAgICAgICAgICAgIGhlYWRlcnM6IHsgXCJDb250ZW50LVR5cGVcIjogXCJhcHBsaWNhdGlvbi9qc29uXCIsIEF1dGhvcml6YXRpb246IGBCZWFyZXIgJHthcGlLZXl9YCB9LFxuICAgICAgICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IHF1ZXJ5LCBtYXhfcmVzdWx0cyB9KSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKCFyZXMub2spIHJldHVybiBgRXJyb3I6ICR7cmVzLnN0YXR1c30gJHthd2FpdCByZXMudGV4dCgpfWA7XG4gICAgICAgICAgICBjb25zdCBkYXRhOiBhbnkgPSBhd2FpdCByZXMuanNvbigpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgc291cmNlOiBcInBlcnBsZXhpdHlcIixcbiAgICAgICAgICAgICAgcmVzdWx0czogKGRhdGEucmVzdWx0cyB8fCBbXSkubWFwKChyOiBhbnkpID0+ICh7XG4gICAgICAgICAgICAgICAgdGl0bGU6IHIudGl0bGUsXG4gICAgICAgICAgICAgICAgdXJsOiByLnVybCxcbiAgICAgICAgICAgICAgICBzbmlwcGV0OiByLnNuaXBwZXQgPz8gci5jb250ZW50ID8/IFwiXCIsXG4gICAgICAgICAgICAgIH0pKSxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgfVxuICAgICAgICAgIC8vIER1Y2tEdWNrR28gZmFsbGJhY2tcbiAgICAgICAgICBjb25zdCB1cmwgPSBuZXcgVVJMKFwiaHR0cHM6Ly9kdWNrZHVja2dvLmNvbS9odG1sL1wiKTtcbiAgICAgICAgICB1cmwuc2VhcmNoUGFyYW1zLnNldChcInFcIiwgcXVlcnkpO1xuICAgICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKHVybC50b1N0cmluZygpLCB7IHNpZ25hbCwgaGVhZGVyczogZGRnSGVhZGVycygpIH0pO1xuICAgICAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gYEVycm9yOiAke3Jlcy5zdGF0dXN9YDtcbiAgICAgICAgICBjb25zdCBodG1sID0gYXdhaXQgcmVzLnRleHQoKTtcbiAgICAgICAgICBjb25zdCBsaW5rczogeyB0aXRsZTogc3RyaW5nOyB1cmw6IHN0cmluZyB9W10gPSBbXTtcbiAgICAgICAgICBjb25zdCByZSA9IC88YVtePl0rY2xhc3M9XCJyZXN1bHRfX2FcIltePl0raHJlZj1cIihbXlwiXSspXCJbXj5dKj4oW1xcc1xcU10qPyk8XFwvYT4vZztcbiAgICAgICAgICBsZXQgbTtcbiAgICAgICAgICB3aGlsZSAoKG0gPSByZS5leGVjKGh0bWwpKSAmJiBsaW5rcy5sZW5ndGggPCBtYXhfcmVzdWx0cykge1xuICAgICAgICAgICAgY29uc3QgdSA9IGRlY29kZURkZyhtWzFdKTtcbiAgICAgICAgICAgIGNvbnN0IHQgPSBzdHJpcEh0bWwobVsyXSk7XG4gICAgICAgICAgICBpZiAodSAmJiAhbGlua3Muc29tZSgoeCkgPT4geC51cmwgPT09IHUpKSBsaW5rcy5wdXNoKHsgdGl0bGU6IHQsIHVybDogdSB9KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgcmV0dXJuIHsgc291cmNlOiBcImR1Y2tkdWNrZ29cIiwgcmVzdWx0czogbGlua3MgfTtcbiAgICAgICAgfSBjYXRjaCAoZTogYW55KSB7XG4gICAgICAgICAgd2FybihlLm1lc3NhZ2UpO1xuICAgICAgICAgIHJldHVybiBgRXJyb3I6ICR7ZS5tZXNzYWdlfWA7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSksXG4gICk7XG5cbiAgdG9vbHMucHVzaChcbiAgICB0b29sKHtcbiAgICAgIG5hbWU6IFwic29uYXJfYW5zd2VyXCIsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgXCJBc2sgUGVycGxleGl0eSBTb25hciBhIHF1ZXN0aW9uOyByZXR1cm5zIGEgd2ViLWdyb3VuZGVkIGFuc3dlciB3aXRoIGNpdGF0aW9ucy4gUmVxdWlyZXMgQVBJIGtleS5cIixcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgcXVlc3Rpb246IHouc3RyaW5nKCksXG4gICAgICAgIHJlY2VuY3k6IHouZW51bShbXCJob3VyXCIsIFwiZGF5XCIsIFwid2Vla1wiLCBcIm1vbnRoXCIsIFwieWVhclwiXSkub3B0aW9uYWwoKSxcbiAgICAgIH0sXG4gICAgICBpbXBsZW1lbnRhdGlvbjogYXN5bmMgKHsgcXVlc3Rpb24sIHJlY2VuY3kgfSwgeyBzdGF0dXMsIHNpZ25hbCB9KSA9PiB7XG4gICAgICAgIGlmICghYXBpS2V5KSByZXR1cm4gXCJFcnJvcjogTm8gUEVSUExFWElUWSBBUEkga2V5IGNvbmZpZ3VyZWQuXCI7XG4gICAgICAgIHN0YXR1cyhcIkNhbGxpbmcgU29uYXIuLi5cIik7XG4gICAgICAgIGNvbnN0IGJvZHk6IGFueSA9IHtcbiAgICAgICAgICBtb2RlbDogc29uYXJNb2RlbCxcbiAgICAgICAgICBtZXNzYWdlczogW3sgcm9sZTogXCJ1c2VyXCIsIGNvbnRlbnQ6IHF1ZXN0aW9uIH1dLFxuICAgICAgICB9O1xuICAgICAgICBpZiAocmVjZW5jeSkgYm9keS5zZWFyY2hfcmVjZW5jeV9maWx0ZXIgPSByZWNlbmN5O1xuICAgICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChgJHtQUExYX0JBU0V9L2NoYXQvY29tcGxldGlvbnNgLCB7XG4gICAgICAgICAgbWV0aG9kOiBcIlBPU1RcIixcbiAgICAgICAgICBzaWduYWwsXG4gICAgICAgICAgaGVhZGVyczogeyBcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIiwgQXV0aG9yaXphdGlvbjogYEJlYXJlciAke2FwaUtleX1gIH0sXG4gICAgICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoYm9keSksXG4gICAgICAgIH0pO1xuICAgICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIGBFcnJvcjogJHtyZXMuc3RhdHVzfSAke2F3YWl0IHJlcy50ZXh0KCl9YDtcbiAgICAgICAgY29uc3QgZGF0YTogYW55ID0gYXdhaXQgcmVzLmpzb24oKTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBhbnN3ZXI6IGRhdGEuY2hvaWNlcz8uWzBdPy5tZXNzYWdlPy5jb250ZW50ID8/IFwiXCIsXG4gICAgICAgICAgY2l0YXRpb25zOiBkYXRhLmNpdGF0aW9ucyA/PyBkYXRhLnNlYXJjaF9yZXN1bHRzID8/IFtdLFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICB9KSxcbiAgKTtcblxuICB0b29scy5wdXNoKFxuICAgIHRvb2woe1xuICAgICAgbmFtZTogXCJmZXRjaF91cmxcIixcbiAgICAgIGRlc2NyaXB0aW9uOiBcIkZldGNoIGEgVVJMOyBIVE1MIGlzIHN0cmlwcGVkIHRvIHRleHQuXCIsXG4gICAgICBwYXJhbWV0ZXJzOiB7XG4gICAgICAgIHVybDogei5zdHJpbmcoKS51cmwoKSxcbiAgICAgICAgbWF4X2NoYXJzOiB6Lm51bWJlcigpLmludCgpLm1pbig1MDApLm1heCgyMDAwMDApLm9wdGlvbmFsKCkuZGVmYXVsdCg0MDAwMCksXG4gICAgICB9LFxuICAgICAgaW1wbGVtZW50YXRpb246IGFzeW5jICh7IHVybCwgbWF4X2NoYXJzIH0sIHsgc3RhdHVzLCBzaWduYWwgfSkgPT4ge1xuICAgICAgICBzdGF0dXMoYEZldGNoaW5nICR7dXJsfWApO1xuICAgICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaCh1cmwsIHsgc2lnbmFsLCBoZWFkZXJzOiBkZGdIZWFkZXJzKCkgfSk7XG4gICAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gYEVycm9yOiAke3Jlcy5zdGF0dXN9ICR7cmVzLnN0YXR1c1RleHR9YDtcbiAgICAgICAgY29uc3QgY3QgPSByZXMuaGVhZGVycy5nZXQoXCJjb250ZW50LXR5cGVcIikgfHwgXCJcIjtcbiAgICAgICAgY29uc3QgcmF3ID0gYXdhaXQgcmVzLnRleHQoKTtcbiAgICAgICAgY29uc3QgdGV4dCA9IGN0LmluY2x1ZGVzKFwiaHRtbFwiKSA/IHN0cmlwSHRtbChyYXcpIDogcmF3O1xuICAgICAgICByZXR1cm4geyB1cmwsIGNvbnRlbnQ6IHRleHQuc2xpY2UoMCwgbWF4X2NoYXJzKSwgdHJ1bmNhdGVkOiB0ZXh0Lmxlbmd0aCA+IG1heF9jaGFycyB9O1xuICAgICAgfSxcbiAgICB9KSxcbiAgKTtcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gRklMRVNZU1RFTVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgdG9vbHMucHVzaChcbiAgICB0b29sKHtcbiAgICAgIG5hbWU6IFwicmVhZF9maWxlXCIsXG4gICAgICBkZXNjcmlwdGlvbjogXCJSZWFkIGEgVVRGLTggZmlsZSBmcm9tIHRoZSB3b3JraW5nIGRpcmVjdG9yeS5cIixcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgcGF0aDogei5zdHJpbmcoKSxcbiAgICAgICAgb2Zmc2V0OiB6Lm51bWJlcigpLmludCgpLm1pbigwKS5vcHRpb25hbCgpLmRlc2NyaWJlKFwiU3RhcnQgbGluZSAoMS1iYXNlZClcIiksXG4gICAgICAgIGxpbWl0OiB6Lm51bWJlcigpLmludCgpLm1pbigxKS5tYXgoNTAwMDApLm9wdGlvbmFsKCksXG4gICAgICB9LFxuICAgICAgaW1wbGVtZW50YXRpb246IGFzeW5jICh7IHBhdGgsIG9mZnNldCwgbGltaXQgfSkgPT4ge1xuICAgICAgICBjb25zdCBwID0gc2FmZUpvaW4od29ya2RpciwgcGF0aCk7XG4gICAgICAgIGlmICghcCkgcmV0dXJuIGBFcnJvcjogcGF0aCAnJHtwYXRofScgZXNjYXBlcyB3b3JrZGlyYDtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICBjb25zdCBjb250ZW50ID0gYXdhaXQgcmVhZEZpbGUocCwgXCJ1dGYtOFwiKTtcbiAgICAgICAgICBpZiAoIW9mZnNldCAmJiAhbGltaXQpIHJldHVybiB7IHBhdGgsIGNvbnRlbnQgfTtcbiAgICAgICAgICBjb25zdCBsaW5lcyA9IGNvbnRlbnQuc3BsaXQoXCJcXG5cIik7XG4gICAgICAgICAgY29uc3Qgc3RhcnQgPSBNYXRoLm1heCgwLCAob2Zmc2V0ID8/IDEpIC0gMSk7XG4gICAgICAgICAgY29uc3QgZW5kID0gbGltaXQgPyBzdGFydCArIGxpbWl0IDogbGluZXMubGVuZ3RoO1xuICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBwYXRoLFxuICAgICAgICAgICAgY29udGVudDogbGluZXMuc2xpY2Uoc3RhcnQsIGVuZCkuam9pbihcIlxcblwiKSxcbiAgICAgICAgICAgIGZyb21fbGluZTogc3RhcnQgKyAxLFxuICAgICAgICAgICAgdG9fbGluZTogTWF0aC5taW4oZW5kLCBsaW5lcy5sZW5ndGgpLFxuICAgICAgICAgICAgdG90YWxfbGluZXM6IGxpbmVzLmxlbmd0aCxcbiAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlOiBhbnkpIHtcbiAgICAgICAgICByZXR1cm4gYEVycm9yOiAke2UubWVzc2FnZX1gO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pLFxuICApO1xuXG4gIHRvb2xzLnB1c2goXG4gICAgdG9vbCh7XG4gICAgICBuYW1lOiBcIndyaXRlX2ZpbGVcIixcbiAgICAgIGRlc2NyaXB0aW9uOiBcIldyaXRlIGEgZmlsZSAoY3JlYXRlcyBwYXJlbnRzKS4gT3ZlcndyaXRlcy5cIixcbiAgICAgIHBhcmFtZXRlcnM6IHsgcGF0aDogei5zdHJpbmcoKSwgY29udGVudDogei5zdHJpbmcoKSB9LFxuICAgICAgaW1wbGVtZW50YXRpb246IGFzeW5jICh7IHBhdGgsIGNvbnRlbnQgfSwgeyBzdGF0dXMgfSkgPT4ge1xuICAgICAgICBjb25zdCBwID0gc2FmZUpvaW4od29ya2RpciwgcGF0aCk7XG4gICAgICAgIGlmICghcCkgcmV0dXJuIGBFcnJvcjogcGF0aCBlc2NhcGVzIHdvcmtkaXJgO1xuICAgICAgICBhd2FpdCBta2RpcihkaXJuYW1lKHApLCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcbiAgICAgICAgYXdhaXQgd3JpdGVGaWxlKHAsIGNvbnRlbnQsIFwidXRmLThcIik7XG4gICAgICAgIHN0YXR1cyhgV3JvdGUgJHtwYXRofSAoJHtjb250ZW50Lmxlbmd0aH0gYnl0ZXMpYCk7XG4gICAgICAgIHJldHVybiB7IHBhdGgsIGJ5dGVzOiBjb250ZW50Lmxlbmd0aCwgb2s6IHRydWUgfTtcbiAgICAgIH0sXG4gICAgfSksXG4gICk7XG5cbiAgdG9vbHMucHVzaChcbiAgICB0b29sKHtcbiAgICAgIG5hbWU6IFwiZWRpdF9maWxlXCIsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgXCJSZXBsYWNlIGBvbGRfc3RyaW5nYCB3aXRoIGBuZXdfc3RyaW5nYCBpbiBhIGZpbGUuIGBvbGRfc3RyaW5nYCBtdXN0IGJlIHVuaXF1ZSB1bmxlc3MgYHJlcGxhY2VfYWxsYCBpcyB0cnVlLlwiLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICBwYXRoOiB6LnN0cmluZygpLFxuICAgICAgICBvbGRfc3RyaW5nOiB6LnN0cmluZygpLFxuICAgICAgICBuZXdfc3RyaW5nOiB6LnN0cmluZygpLFxuICAgICAgICByZXBsYWNlX2FsbDogei5ib29sZWFuKCkub3B0aW9uYWwoKS5kZWZhdWx0KGZhbHNlKSxcbiAgICAgIH0sXG4gICAgICBpbXBsZW1lbnRhdGlvbjogYXN5bmMgKHsgcGF0aCwgb2xkX3N0cmluZywgbmV3X3N0cmluZywgcmVwbGFjZV9hbGwgfSkgPT4ge1xuICAgICAgICBjb25zdCBwID0gc2FmZUpvaW4od29ya2RpciwgcGF0aCk7XG4gICAgICAgIGlmICghcCkgcmV0dXJuIGBFcnJvcjogcGF0aCBlc2NhcGVzIHdvcmtkaXJgO1xuICAgICAgICBpZiAoIWV4aXN0c1N5bmMocCkpIHJldHVybiBgRXJyb3I6IGZpbGUgbm90IGZvdW5kOiAke3BhdGh9YDtcbiAgICAgICAgY29uc3QgY3VyID0gYXdhaXQgcmVhZEZpbGUocCwgXCJ1dGYtOFwiKTtcbiAgICAgICAgaWYgKHJlcGxhY2VfYWxsKSB7XG4gICAgICAgICAgY29uc3Qgb3V0ID0gY3VyLnNwbGl0KG9sZF9zdHJpbmcpLmpvaW4obmV3X3N0cmluZyk7XG4gICAgICAgICAgaWYgKG91dCA9PT0gY3VyKSByZXR1cm4gXCJFcnJvcjogb2xkX3N0cmluZyBub3QgZm91bmRcIjtcbiAgICAgICAgICBhd2FpdCB3cml0ZUZpbGUocCwgb3V0LCBcInV0Zi04XCIpO1xuICAgICAgICAgIHJldHVybiB7IHBhdGgsIHJlcGxhY2VtZW50czogY3VyLnNwbGl0KG9sZF9zdHJpbmcpLmxlbmd0aCAtIDEsIG9rOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgaWR4ID0gY3VyLmluZGV4T2Yob2xkX3N0cmluZyk7XG4gICAgICAgIGlmIChpZHggPCAwKSByZXR1cm4gXCJFcnJvcjogb2xkX3N0cmluZyBub3QgZm91bmRcIjtcbiAgICAgICAgaWYgKGN1ci5pbmRleE9mKG9sZF9zdHJpbmcsIGlkeCArIDEpID49IDApXG4gICAgICAgICAgcmV0dXJuIFwiRXJyb3I6IG9sZF9zdHJpbmcgaXMgbm90IHVuaXF1ZS4gUGFzcyByZXBsYWNlX2FsbD10cnVlIG9yIGV4cGFuZCB0aGUgc25pcHBldC5cIjtcbiAgICAgICAgYXdhaXQgd3JpdGVGaWxlKHAsIGN1ci5zbGljZSgwLCBpZHgpICsgbmV3X3N0cmluZyArIGN1ci5zbGljZShpZHggKyBvbGRfc3RyaW5nLmxlbmd0aCksIFwidXRmLThcIik7XG4gICAgICAgIHJldHVybiB7IHBhdGgsIG9rOiB0cnVlIH07XG4gICAgICB9LFxuICAgIH0pLFxuICApO1xuXG4gIHRvb2xzLnB1c2goXG4gICAgdG9vbCh7XG4gICAgICBuYW1lOiBcImxpc3RfZGlyXCIsXG4gICAgICBkZXNjcmlwdGlvbjogXCJMaXN0IGRpcmVjdG9yeSBjb250ZW50cy5cIixcbiAgICAgIHBhcmFtZXRlcnM6IHsgcGF0aDogei5zdHJpbmcoKS5vcHRpb25hbCgpLmRlZmF1bHQoXCIuXCIpIH0sXG4gICAgICBpbXBsZW1lbnRhdGlvbjogYXN5bmMgKHsgcGF0aCB9KSA9PiB7XG4gICAgICAgIGNvbnN0IHAgPSBzYWZlSm9pbih3b3JrZGlyLCBwYXRoKTtcbiAgICAgICAgaWYgKCFwKSByZXR1cm4gXCJFcnJvcjogZXNjYXBlcyB3b3JrZGlyXCI7XG4gICAgICAgIGNvbnN0IGVudHJpZXMgPSBhd2FpdCByZWFkZGlyKHAsIHsgd2l0aEZpbGVUeXBlczogdHJ1ZSB9KTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBwYXRoLFxuICAgICAgICAgIGVudHJpZXM6IGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICAgICAgZW50cmllcy5tYXAoYXN5bmMgKGUpID0+IHtcbiAgICAgICAgICAgICAgY29uc3QgZnVsbCA9IGpvaW4ocCwgZS5uYW1lKTtcbiAgICAgICAgICAgICAgbGV0IHNpemUgPSAwO1xuICAgICAgICAgICAgICB0cnkgeyBzaXplID0gKGF3YWl0IHN0YXQoZnVsbCkpLnNpemU7IH0gY2F0Y2gge31cbiAgICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBuYW1lOiBlLm5hbWUsXG4gICAgICAgICAgICAgICAgdHlwZTogZS5pc0RpcmVjdG9yeSgpID8gXCJkaXJcIiA6IGUuaXNGaWxlKCkgPyBcImZpbGVcIiA6IFwib3RoZXJcIixcbiAgICAgICAgICAgICAgICBzaXplLFxuICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfSksXG4gICAgICAgICAgKSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgfSksXG4gICk7XG5cbiAgdG9vbHMucHVzaChcbiAgICB0b29sKHtcbiAgICAgIG5hbWU6IFwiZ2xvYlwiLFxuICAgICAgZGVzY3JpcHRpb246IFwiTWF0Y2ggZmlsZXMgYnkgZ2xvYiAoZS5nLiAnKiovKi50cycpLiBSZXR1cm5zIHJlbGF0aXZlIHBhdGhzLlwiLFxuICAgICAgcGFyYW1ldGVyczogeyBwYXR0ZXJuOiB6LnN0cmluZygpLCBjd2Q6IHouc3RyaW5nKCkub3B0aW9uYWwoKSB9LFxuICAgICAgaW1wbGVtZW50YXRpb246IGFzeW5jICh7IHBhdHRlcm4sIGN3ZCB9LCB7IHN0YXR1cyB9KSA9PiB7XG4gICAgICAgIGNvbnN0IGJhc2UgPSBzYWZlSm9pbih3b3JrZGlyLCBjd2QpO1xuICAgICAgICBpZiAoIWJhc2UpIHJldHVybiBcIkVycm9yOiBjd2QgZXNjYXBlcyB3b3JrZGlyXCI7XG4gICAgICAgIGNvbnN0IG91dDogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgYXdhaXQgd2FsayhiYXNlLCBhc3luYyAoZnVsbCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHJlbCA9IHJlbGF0aXZlKGJhc2UsIGZ1bGwpO1xuICAgICAgICAgIGlmIChtYXRjaEdsb2IocmVsLCBwYXR0ZXJuKSkgb3V0LnB1c2gocmVsKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHN0YXR1cyhgTWF0Y2hlZCAke291dC5sZW5ndGh9YCk7XG4gICAgICAgIHJldHVybiB7IHBhdHRlcm4sIG1hdGNoZXM6IG91dC5zbGljZSgwLCAxMDAwKSwgY291bnQ6IG91dC5sZW5ndGggfTtcbiAgICAgIH0sXG4gICAgfSksXG4gICk7XG5cbiAgdG9vbHMucHVzaChcbiAgICB0b29sKHtcbiAgICAgIG5hbWU6IFwiZ3JlcFwiLFxuICAgICAgZGVzY3JpcHRpb246IFwiU2VhcmNoIGZpbGUgY29udGVudHMgd2l0aCBhIHJlZ2V4LlwiLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICBwYXR0ZXJuOiB6LnN0cmluZygpLFxuICAgICAgICBwYXRoOiB6LnN0cmluZygpLm9wdGlvbmFsKCkuZGVmYXVsdChcIi5cIiksXG4gICAgICAgIGdsb2I6IHouc3RyaW5nKCkub3B0aW9uYWwoKSxcbiAgICAgICAgaWdub3JlX2Nhc2U6IHouYm9vbGVhbigpLm9wdGlvbmFsKCksXG4gICAgICAgIG1heF9yZXN1bHRzOiB6Lm51bWJlcigpLmludCgpLm1pbigxKS5tYXgoMjAwMCkub3B0aW9uYWwoKS5kZWZhdWx0KDIwMCksXG4gICAgICB9LFxuICAgICAgaW1wbGVtZW50YXRpb246IGFzeW5jICh7IHBhdHRlcm4sIHBhdGgsIGdsb2IsIGlnbm9yZV9jYXNlLCBtYXhfcmVzdWx0cyB9KSA9PiB7XG4gICAgICAgIGNvbnN0IGJhc2UgPSBzYWZlSm9pbih3b3JrZGlyLCBwYXRoKTtcbiAgICAgICAgaWYgKCFiYXNlKSByZXR1cm4gXCJFcnJvcjogZXNjYXBlcyB3b3JrZGlyXCI7XG4gICAgICAgIGNvbnN0IHJlID0gbmV3IFJlZ0V4cChwYXR0ZXJuLCBpZ25vcmVfY2FzZSA/IFwiaVwiIDogXCJcIik7XG4gICAgICAgIGNvbnN0IGhpdHM6IHsgZmlsZTogc3RyaW5nOyBsaW5lOiBudW1iZXI7IHRleHQ6IHN0cmluZyB9W10gPSBbXTtcbiAgICAgICAgYXdhaXQgd2FsayhiYXNlLCBhc3luYyAoZnVsbCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHJlbCA9IHJlbGF0aXZlKHdvcmtkaXIsIGZ1bGwpO1xuICAgICAgICAgIGlmIChnbG9iICYmICFtYXRjaEdsb2IocmVsLCBnbG9iKSkgcmV0dXJuO1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBjb250ZW50ID0gYXdhaXQgcmVhZEZpbGUoZnVsbCwgXCJ1dGYtOFwiKTtcbiAgICAgICAgICAgIGNvbnN0IGxpbmVzID0gY29udGVudC5zcGxpdChcIlxcblwiKTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGluZXMubGVuZ3RoICYmIGhpdHMubGVuZ3RoIDwgbWF4X3Jlc3VsdHM7IGkrKykge1xuICAgICAgICAgICAgICBpZiAocmUudGVzdChsaW5lc1tpXSkpIGhpdHMucHVzaCh7IGZpbGU6IHJlbCwgbGluZTogaSArIDEsIHRleHQ6IGxpbmVzW2ldLnNsaWNlKDAsIDMwMCkgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaCB7fVxuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIHsgcGF0dGVybiwgY291bnQ6IGhpdHMubGVuZ3RoLCBoaXRzIH07XG4gICAgICB9LFxuICAgIH0pLFxuICApO1xuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTSEVMTFxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgaWYgKGVuYWJsZVNoZWxsKSB7XG4gICAgdG9vbHMucHVzaChcbiAgICAgIHRvb2woe1xuICAgICAgICBuYW1lOiBcInNoZWxsX2V4ZWNcIixcbiAgICAgICAgZGVzY3JpcHRpb246IFwiUnVuIGEgc2hlbGwgY29tbWFuZCAoYmFzaCkgaW4gd29ya2Rpci4gUmV0dXJucyBzdGRvdXQvc3RkZXJyLlwiLFxuICAgICAgICBwYXJhbWV0ZXJzOiB7XG4gICAgICAgICAgY29tbWFuZDogei5zdHJpbmcoKSxcbiAgICAgICAgICBjd2Q6IHouc3RyaW5nKCkub3B0aW9uYWwoKSxcbiAgICAgICAgICB0aW1lb3V0X21zOiB6Lm51bWJlcigpLmludCgpLm9wdGlvbmFsKCksXG4gICAgICAgIH0sXG4gICAgICAgIGltcGxlbWVudGF0aW9uOiBhc3luYyAoeyBjb21tYW5kLCBjd2QsIHRpbWVvdXRfbXMgfSwgeyBzdGF0dXMsIHdhcm4gfSkgPT4ge1xuICAgICAgICAgIGNvbnN0IGN3ZFBhdGggPSBzYWZlSm9pbih3b3JrZGlyLCBjd2QpO1xuICAgICAgICAgIGlmICghY3dkUGF0aCkgcmV0dXJuIFwiRXJyb3I6IGN3ZCBlc2NhcGVzIHdvcmtkaXJcIjtcbiAgICAgICAgICBzdGF0dXMoYCQgJHtjb21tYW5kfWApO1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IHN0ZG91dCwgc3RkZXJyIH0gPSBhd2FpdCBleGVjQXN5bmMoY29tbWFuZCwge1xuICAgICAgICAgICAgICBjd2Q6IGN3ZFBhdGgsXG4gICAgICAgICAgICAgIHRpbWVvdXQ6IHRpbWVvdXRfbXMgPz8gc2hlbGxUaW1lb3V0TXMsXG4gICAgICAgICAgICAgIG1heEJ1ZmZlcjogMTAgKiAxMDI0ICogMTAyNCxcbiAgICAgICAgICAgICAgc2hlbGw6IFwiL2Jpbi9iYXNoXCIsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJldHVybiB7IHN0ZG91dCwgc3RkZXJyLCBvazogdHJ1ZSB9O1xuICAgICAgICAgIH0gY2F0Y2ggKGU6IGFueSkge1xuICAgICAgICAgICAgd2FybihlLm1lc3NhZ2UpO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3Rkb3V0OiBlLnN0ZG91dCA/PyBcIlwiLCBzdGRlcnI6IGUuc3RkZXJyID8/IGUubWVzc2FnZSwgb2s6IGZhbHNlLCBjb2RlOiBlLmNvZGUgfTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICB9KSxcbiAgICApO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFRPRE9TXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB0b29scy5wdXNoKFxuICAgIHRvb2woe1xuICAgICAgbmFtZTogXCJ0b2RvX3dyaXRlXCIsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgXCJDcmVhdGUgb3IgcmVwbGFjZSB0aGUgdG9kbyBsaXN0LiBFYWNoIGl0ZW06IHsgZGVzY3JpcHRpb246IHN0cmluZywgc3RhdHVzPzogJ3BlbmRpbmcnfCdpbl9wcm9ncmVzcyd8J2NvbXBsZXRlZCcgfS5cIixcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgdG9kb3M6IHouYXJyYXkoXG4gICAgICAgICAgei5vYmplY3Qoe1xuICAgICAgICAgICAgZGVzY3JpcHRpb246IHouc3RyaW5nKCksXG4gICAgICAgICAgICBzdGF0dXM6IHouZW51bShbXCJwZW5kaW5nXCIsIFwiaW5fcHJvZ3Jlc3NcIiwgXCJjb21wbGV0ZWRcIl0pLm9wdGlvbmFsKCkuZGVmYXVsdChcInBlbmRpbmdcIiksXG4gICAgICAgICAgfSksXG4gICAgICAgICksXG4gICAgICB9LFxuICAgICAgaW1wbGVtZW50YXRpb246IGFzeW5jICh7IHRvZG9zIH0pID0+IHtcbiAgICAgICAgY29uc3QgZiA9IGpvaW4oYWdlbnREaXIod29ya2RpciksIFwidG9kb3MuanNvblwiKTtcbiAgICAgICAgYXdhaXQgd3JpdGVGaWxlKGYsIEpTT04uc3RyaW5naWZ5KHRvZG9zLCBudWxsLCAyKSwgXCJ1dGYtOFwiKTtcbiAgICAgICAgcmV0dXJuIHsgY291bnQ6IHRvZG9zLmxlbmd0aCwgb2s6IHRydWUgfTtcbiAgICAgIH0sXG4gICAgfSksXG4gICk7XG5cbiAgdG9vbHMucHVzaChcbiAgICB0b29sKHtcbiAgICAgIG5hbWU6IFwidG9kb19yZWFkXCIsXG4gICAgICBkZXNjcmlwdGlvbjogXCJSZWFkIHRoZSBjdXJyZW50IHRvZG8gbGlzdC5cIixcbiAgICAgIHBhcmFtZXRlcnM6IHt9LFxuICAgICAgaW1wbGVtZW50YXRpb246IGFzeW5jICgpID0+IHtcbiAgICAgICAgY29uc3QgZiA9IGpvaW4oYWdlbnREaXIod29ya2RpciksIFwidG9kb3MuanNvblwiKTtcbiAgICAgICAgaWYgKCFleGlzdHNTeW5jKGYpKSByZXR1cm4geyB0b2RvczogW10gfTtcbiAgICAgICAgdHJ5IHsgcmV0dXJuIHsgdG9kb3M6IEpTT04ucGFyc2UoYXdhaXQgcmVhZEZpbGUoZiwgXCJ1dGYtOFwiKSkgfTsgfVxuICAgICAgICBjYXRjaCB7IHJldHVybiB7IHRvZG9zOiBbXSB9OyB9XG4gICAgICB9LFxuICAgIH0pLFxuICApO1xuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBNRU1PUllcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHRvb2xzLnB1c2goXG4gICAgdG9vbCh7XG4gICAgICBuYW1lOiBcIm1lbW9yeV93cml0ZVwiLFxuICAgICAgZGVzY3JpcHRpb246IFwiQXBwZW5kIGEgZHVyYWJsZSBmYWN0IHRvIGFnZW50IG1lbW9yeSAoa2VwdCBhY3Jvc3Mgc2Vzc2lvbnMgaW4gLmFnZW50L21lbW9yeS5tZCkuXCIsXG4gICAgICBwYXJhbWV0ZXJzOiB7IGZhY3Q6IHouc3RyaW5nKCkgfSxcbiAgICAgIGltcGxlbWVudGF0aW9uOiBhc3luYyAoeyBmYWN0IH0pID0+IHtcbiAgICAgICAgY29uc3QgZiA9IGpvaW4oYWdlbnREaXIod29ya2RpciksIFwibWVtb3J5Lm1kXCIpO1xuICAgICAgICBhd2FpdCBhcHBlbmRGaWxlKGYsIGAtICR7bmV3IERhdGUoKS50b0lTT1N0cmluZygpLnNsaWNlKDAsIDEwKX06ICR7ZmFjdH1cXG5gLCBcInV0Zi04XCIpO1xuICAgICAgICByZXR1cm4geyBvazogdHJ1ZSB9O1xuICAgICAgfSxcbiAgICB9KSxcbiAgKTtcblxuICB0b29scy5wdXNoKFxuICAgIHRvb2woe1xuICAgICAgbmFtZTogXCJtZW1vcnlfcmVhZFwiLFxuICAgICAgZGVzY3JpcHRpb246IFwiUmVhZCB0aGUgYWdlbnQgbWVtb3J5LlwiLFxuICAgICAgcGFyYW1ldGVyczoge30sXG4gICAgICBpbXBsZW1lbnRhdGlvbjogYXN5bmMgKCkgPT4ge1xuICAgICAgICBjb25zdCBmID0gam9pbihhZ2VudERpcih3b3JrZGlyKSwgXCJtZW1vcnkubWRcIik7XG4gICAgICAgIGlmICghZXhpc3RzU3luYyhmKSkgcmV0dXJuIHsgbWVtb3J5OiBcIlwiIH07XG4gICAgICAgIHJldHVybiB7IG1lbW9yeTogYXdhaXQgcmVhZEZpbGUoZiwgXCJ1dGYtOFwiKSB9O1xuICAgICAgfSxcbiAgICB9KSxcbiAgKTtcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gU0tJTExTXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB0b29scy5wdXNoKFxuICAgIHRvb2woe1xuICAgICAgbmFtZTogXCJsb2FkX3NraWxsXCIsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgXCJMb2FkIHRoZSBmdWxsIGluc3RydWN0aW9ucyBmb3IgYSBuYW1lZCBza2lsbC4gVXNlIHRoZSBuYW1lcyBsaXN0ZWQgaW4gdGhlIHN5c3RlbSBwcm9tcHQuXCIsXG4gICAgICBwYXJhbWV0ZXJzOiB7IG5hbWU6IHouc3RyaW5nKCkgfSxcbiAgICAgIGltcGxlbWVudGF0aW9uOiBhc3luYyAoeyBuYW1lIH0pID0+IHtcbiAgICAgICAgY29uc3Qgc2tpbGxzID0gYXdhaXQgbG9hZE1kRGlyKHNraWxsc0Rpcik7XG4gICAgICAgIGNvbnN0IHMgPSBza2lsbHMuZmluZCgoeCkgPT4geC5uYW1lID09PSBuYW1lKTtcbiAgICAgICAgaWYgKCFzKSByZXR1cm4gYEVycm9yOiBza2lsbCAnJHtuYW1lfScgbm90IGZvdW5kLiBBdmFpbGFibGU6ICR7c2tpbGxzLm1hcCgoeCkgPT4geC5uYW1lKS5qb2luKFwiLCBcIil9YDtcbiAgICAgICAgcmV0dXJuIHsgbmFtZTogcy5uYW1lLCBkZXNjcmlwdGlvbjogcy5kZXNjcmlwdGlvbiwgaW5zdHJ1Y3Rpb25zOiBzLmJvZHkgfTtcbiAgICAgIH0sXG4gICAgfSksXG4gICk7XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFNVQkFHRU5UXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB0b29scy5wdXNoKFxuICAgIHRvb2woe1xuICAgICAgbmFtZTogXCJzdWJhZ2VudFwiLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgIFwiU3Bhd24gYSBzdWJhZ2VudCAoc2VwYXJhdGUgY29udGV4dCkgdG8gaGFuZGxlIGFuIGluZGVwZW5kZW50IHN1YnRhc2suIFBhc3MgYSBmb2N1c2VkIG9iamVjdGl2ZS4gUmV0dXJucyBpdHMgZmluYWwgYW5zd2VyLiBVc2VmdWwgZm9yIHJlc2VhcmNoLCBsYXJnZSByZWFkcywgb3IgYW55dGhpbmcgdGhhdCB3b3VsZCBjbHV0dGVyIG1haW4gY29udGV4dC5cIixcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgb2JqZWN0aXZlOiB6LnN0cmluZygpLFxuICAgICAgICBtYXhfdHVybnM6IHoubnVtYmVyKCkuaW50KCkubWluKDEpLm1heCg1MCkub3B0aW9uYWwoKS5kZWZhdWx0KDIwKSxcbiAgICAgIH0sXG4gICAgICBpbXBsZW1lbnRhdGlvbjogYXN5bmMgKHsgb2JqZWN0aXZlLCBtYXhfdHVybnMgfSwgeyBzdGF0dXMsIHdhcm4sIHNpZ25hbCB9KSA9PiB7XG4gICAgICAgIHN0YXR1cyhcIlNwYXduaW5nIHN1YmFnZW50Li4uXCIpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgIGNvbnN0IGNsaWVudCA9IGN0bC5jbGllbnQ7XG4gICAgICAgICAgY29uc3QgbW9kZWwgPSBzdWJhZ2VudE1vZGVsS2V5XG4gICAgICAgICAgICA/IGF3YWl0IGNsaWVudC5sbG0ubW9kZWwoc3ViYWdlbnRNb2RlbEtleSlcbiAgICAgICAgICAgIDogYXdhaXQgY2xpZW50LmxsbS5tb2RlbCgpO1xuXG4gICAgICAgICAgY29uc3QgY2hhdCA9IENoYXQuZW1wdHkoKTtcbiAgICAgICAgICBjaGF0LmFwcGVuZChcbiAgICAgICAgICAgIFwic3lzdGVtXCIsXG4gICAgICAgICAgICBcIllvdSBhcmUgYSBmb2N1c2VkIHN1YmFnZW50LiBVc2UgdG9vbHMgdG8gY29tcGxldGUgdGhlIG9iamVjdGl2ZTsgcmVzcG9uZCBPTkxZIHdpdGggdGhlIGZpbmFsIGFuc3dlciB3aGVuIGRvbmUuXCIsXG4gICAgICAgICAgKTtcbiAgICAgICAgICBjaGF0LmFwcGVuZChcInVzZXJcIiwgb2JqZWN0aXZlKTtcblxuICAgICAgICAgIC8vIFN1YmFnZW50IGdldHMgYSBzbWFsbCBzYWZlIHRvb2xraXQgb25seS5cbiAgICAgICAgICBjb25zdCBzdWJUb29scyA9IHRvb2xzLmZpbHRlcigodDogYW55KSA9PlxuICAgICAgICAgICAgW1wid2ViX3NlYXJjaFwiLCBcImZldGNoX3VybFwiLCBcInJlYWRfZmlsZVwiLCBcImxpc3RfZGlyXCIsIFwiZ2xvYlwiLCBcImdyZXBcIl0uaW5jbHVkZXModC5uYW1lKSxcbiAgICAgICAgICApO1xuXG4gICAgICAgICAgbGV0IGFuc3dlciA9IFwiXCI7XG4gICAgICAgICAgYXdhaXQgbW9kZWwuYWN0KGNoYXQsIHN1YlRvb2xzIGFzIGFueSwge1xuICAgICAgICAgICAgc2lnbmFsLFxuICAgICAgICAgICAgbWF4UHJlZGljdGlvblJvdW5kczogbWF4X3R1cm5zLFxuICAgICAgICAgICAgb25NZXNzYWdlOiAobTogYW55KSA9PiB7XG4gICAgICAgICAgICAgIGlmIChtLmdldFJvbGU/LigpID09PSBcImFzc2lzdGFudFwiKSBhbnN3ZXIgPSBtLmdldFRleHQ/LigpIHx8IGFuc3dlcjtcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcmV0dXJuIHsgYW5zd2VyIH07XG4gICAgICAgIH0gY2F0Y2ggKGU6IGFueSkge1xuICAgICAgICAgIHdhcm4oZS5tZXNzYWdlKTtcbiAgICAgICAgICByZXR1cm4gYEVycm9yOiAke2UubWVzc2FnZX1gO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pLFxuICApO1xuXG4gIHJldHVybiB0b29scztcbn1cblxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4vLyBoZWxwZXJzXG4vLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cblxuYXN5bmMgZnVuY3Rpb24gd2FsayhkaXI6IHN0cmluZywgZm46IChmdWxsOiBzdHJpbmcpID0+IFByb21pc2U8dm9pZD4pIHtcbiAgdHJ5IHtcbiAgICBjb25zdCBlbnRyaWVzID0gYXdhaXQgcmVhZGRpcihkaXIsIHsgd2l0aEZpbGVUeXBlczogdHJ1ZSB9KTtcbiAgICBmb3IgKGNvbnN0IGUgb2YgZW50cmllcykge1xuICAgICAgaWYgKGUubmFtZSA9PT0gXCJub2RlX21vZHVsZXNcIiB8fCBlLm5hbWUgPT09IFwiLmdpdFwiIHx8IGUubmFtZSA9PT0gXCIuYWdlbnRcIikgY29udGludWU7XG4gICAgICBjb25zdCBmdWxsID0gam9pbihkaXIsIGUubmFtZSk7XG4gICAgICBpZiAoZS5pc0RpcmVjdG9yeSgpKSBhd2FpdCB3YWxrKGZ1bGwsIGZuKTtcbiAgICAgIGVsc2UgaWYgKGUuaXNGaWxlKCkpIGF3YWl0IGZuKGZ1bGwpO1xuICAgIH1cbiAgfSBjYXRjaCB7fVxufVxuXG5mdW5jdGlvbiBtYXRjaEdsb2IocGF0aDogc3RyaW5nLCBwYXR0ZXJuOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgLy8gVGlueSBnbG9iOiAqKiAtPiAuKiwgKiAtPiBbXi9dKiwgPyAtPiBbXi9dXG4gIGNvbnN0IHJlID1cbiAgICBcIl5cIiArXG4gICAgcGF0dGVyblxuICAgICAgLnJlcGxhY2UoL1suK14ke30oKXxbXFxdXFxcXF0vZywgXCJcXFxcJCZcIilcbiAgICAgIC5yZXBsYWNlKC9cXCpcXCpcXC8vZywgXCIoPzouKi8pP1wiKVxuICAgICAgLnJlcGxhY2UoL1xcKlxcKi9nLCBcIi4qXCIpXG4gICAgICAucmVwbGFjZSgvXFwqL2csIFwiW14vXSpcIilcbiAgICAgIC5yZXBsYWNlKC9cXD8vZywgXCJbXi9dXCIpICtcbiAgICBcIiRcIjtcbiAgcmV0dXJuIG5ldyBSZWdFeHAocmUpLnRlc3QocGF0aC5zcGxpdChcIlxcXFxcIikuam9pbihcIi9cIikpO1xufVxuXG5mdW5jdGlvbiBkZGdIZWFkZXJzKCkge1xuICByZXR1cm4ge1xuICAgIFwiVXNlci1BZ2VudFwiOlxuICAgICAgXCJNb3ppbGxhLzUuMCAoWDExOyBMaW51eCB4ODZfNjQpIEFwcGxlV2ViS2l0LzUzNy4zNiAoS0hUTUwsIGxpa2UgR2Vja28pIENocm9tZS8xMzQuMCBTYWZhcmkvNTM3LjM2XCIsXG4gICAgQWNjZXB0OiBcInRleHQvaHRtbCwqLyo7cT0wLjhcIixcbiAgfTtcbn1cblxuZnVuY3Rpb24gZGVjb2RlRGRnKGhyZWY6IHN0cmluZyk6IHN0cmluZyB8IG51bGwge1xuICB0cnkge1xuICAgIGlmIChocmVmLnN0YXJ0c1dpdGgoXCIvL1wiKSkgaHJlZiA9IFwiaHR0cHM6XCIgKyBocmVmO1xuICAgIGNvbnN0IHUgPSBuZXcgVVJMKGhyZWYpO1xuICAgIGNvbnN0IHJlYWwgPSB1LnNlYXJjaFBhcmFtcy5nZXQoXCJ1ZGRnXCIpO1xuICAgIHJldHVybiByZWFsID8gZGVjb2RlVVJJQ29tcG9uZW50KHJlYWwpIDogaHJlZjtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cbn1cblxuZnVuY3Rpb24gc3RyaXBIdG1sKGh0bWw6IHN0cmluZyk6IHN0cmluZyB7XG4gIHJldHVybiBodG1sXG4gICAgLnJlcGxhY2UoLzxzY3JpcHRbXFxzXFxTXSo/PFxcL3NjcmlwdD4vZ2ksIFwiIFwiKVxuICAgIC5yZXBsYWNlKC88c3R5bGVbXFxzXFxTXSo/PFxcL3N0eWxlPi9naSwgXCIgXCIpXG4gICAgLnJlcGxhY2UoLzxub3NjcmlwdFtcXHNcXFNdKj88XFwvbm9zY3JpcHQ+L2dpLCBcIiBcIilcbiAgICAucmVwbGFjZSgvPFtePl0rPi9nLCBcIiBcIilcbiAgICAucmVwbGFjZSgvJm5ic3A7L2csIFwiIFwiKVxuICAgIC5yZXBsYWNlKC8mYW1wOy9nLCBcIiZcIilcbiAgICAucmVwbGFjZSgvJmx0Oy9nLCBcIjxcIilcbiAgICAucmVwbGFjZSgvJmd0Oy9nLCBcIj5cIilcbiAgICAucmVwbGFjZSgvJnF1b3Q7L2csICdcIicpXG4gICAgLnJlcGxhY2UoLyYjMzk7L2csIFwiJ1wiKVxuICAgIC5yZXBsYWNlKC9cXHMrL2csIFwiIFwiKVxuICAgIC50cmltKCk7XG59XG4iLCAiaW1wb3J0IHsgdHlwZSBQbHVnaW5Db250ZXh0IH0gZnJvbSBcIkBsbXN0dWRpby9zZGtcIjtcbmltcG9ydCB7IGNvbmZpZ1NjaGVtYXRpY3MgfSBmcm9tIFwiLi9jb25maWdTY2hlbWF0aWNzXCI7XG5pbXBvcnQgeyBwcmVwcm9jZXNzIH0gZnJvbSBcIi4vcHJvbXB0UHJlcHJvY2Vzc29yXCI7XG5pbXBvcnQgeyB0b29sc1Byb3ZpZGVyIH0gZnJvbSBcIi4vdG9vbHNQcm92aWRlclwiO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbWFpbihjb250ZXh0OiBQbHVnaW5Db250ZXh0KSB7XG4gIGNvbnRleHQud2l0aENvbmZpZ1NjaGVtYXRpY3MoY29uZmlnU2NoZW1hdGljcyk7XG4gIGNvbnRleHQud2l0aFByb21wdFByZXByb2Nlc3NvcihwcmVwcm9jZXNzKTtcbiAgY29udGV4dC53aXRoVG9vbHNQcm92aWRlcih0b29sc1Byb3ZpZGVyKTtcbn1cbiIsICJpbXBvcnQgeyBMTVN0dWRpb0NsaWVudCwgdHlwZSBQbHVnaW5Db250ZXh0IH0gZnJvbSBcIkBsbXN0dWRpby9zZGtcIjtcblxuZGVjbGFyZSB2YXIgcHJvY2VzczogYW55O1xuXG4vLyBXZSByZWNlaXZlIHJ1bnRpbWUgaW5mb3JtYXRpb24gaW4gdGhlIGVudmlyb25tZW50IHZhcmlhYmxlcy5cbmNvbnN0IGNsaWVudElkZW50aWZpZXIgPSBwcm9jZXNzLmVudi5MTVNfUExVR0lOX0NMSUVOVF9JREVOVElGSUVSO1xuY29uc3QgY2xpZW50UGFzc2tleSA9IHByb2Nlc3MuZW52LkxNU19QTFVHSU5fQ0xJRU5UX1BBU1NLRVk7XG5jb25zdCBiYXNlVXJsID0gcHJvY2Vzcy5lbnYuTE1TX1BMVUdJTl9CQVNFX1VSTDtcblxuY29uc3QgY2xpZW50ID0gbmV3IExNU3R1ZGlvQ2xpZW50KHtcbiAgY2xpZW50SWRlbnRpZmllcixcbiAgY2xpZW50UGFzc2tleSxcbiAgYmFzZVVybCxcbn0pO1xuXG4oZ2xvYmFsVGhpcyBhcyBhbnkpLl9fTE1TX1BMVUdJTl9DT05URVhUID0gdHJ1ZTtcblxubGV0IHByZWRpY3Rpb25Mb29wSGFuZGxlclNldCA9IGZhbHNlO1xubGV0IHByb21wdFByZXByb2Nlc3NvclNldCA9IGZhbHNlO1xubGV0IGNvbmZpZ1NjaGVtYXRpY3NTZXQgPSBmYWxzZTtcbmxldCBnbG9iYWxDb25maWdTY2hlbWF0aWNzU2V0ID0gZmFsc2U7XG5sZXQgdG9vbHNQcm92aWRlclNldCA9IGZhbHNlO1xubGV0IGdlbmVyYXRvclNldCA9IGZhbHNlO1xuXG5jb25zdCBzZWxmUmVnaXN0cmF0aW9uSG9zdCA9IGNsaWVudC5wbHVnaW5zLmdldFNlbGZSZWdpc3RyYXRpb25Ib3N0KCk7XG5cbmNvbnN0IHBsdWdpbkNvbnRleHQ6IFBsdWdpbkNvbnRleHQgPSB7XG4gIHdpdGhQcmVkaWN0aW9uTG9vcEhhbmRsZXI6IChnZW5lcmF0ZSkgPT4ge1xuICAgIGlmIChwcmVkaWN0aW9uTG9vcEhhbmRsZXJTZXQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihcIlByZWRpY3Rpb25Mb29wSGFuZGxlciBhbHJlYWR5IHJlZ2lzdGVyZWRcIik7XG4gICAgfVxuICAgIGlmICh0b29sc1Byb3ZpZGVyU2V0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoXCJQcmVkaWN0aW9uTG9vcEhhbmRsZXIgY2Fubm90IGJlIHVzZWQgd2l0aCBhIHRvb2xzIHByb3ZpZGVyXCIpO1xuICAgIH1cblxuICAgIHByZWRpY3Rpb25Mb29wSGFuZGxlclNldCA9IHRydWU7XG4gICAgc2VsZlJlZ2lzdHJhdGlvbkhvc3Quc2V0UHJlZGljdGlvbkxvb3BIYW5kbGVyKGdlbmVyYXRlKTtcbiAgICByZXR1cm4gcGx1Z2luQ29udGV4dDtcbiAgfSxcbiAgd2l0aFByb21wdFByZXByb2Nlc3NvcjogKHByZXByb2Nlc3MpID0+IHtcbiAgICBpZiAocHJvbXB0UHJlcHJvY2Vzc29yU2V0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoXCJQcm9tcHRQcmVwcm9jZXNzb3IgYWxyZWFkeSByZWdpc3RlcmVkXCIpO1xuICAgIH1cbiAgICBwcm9tcHRQcmVwcm9jZXNzb3JTZXQgPSB0cnVlO1xuICAgIHNlbGZSZWdpc3RyYXRpb25Ib3N0LnNldFByb21wdFByZXByb2Nlc3NvcihwcmVwcm9jZXNzKTtcbiAgICByZXR1cm4gcGx1Z2luQ29udGV4dDtcbiAgfSxcbiAgd2l0aENvbmZpZ1NjaGVtYXRpY3M6IChjb25maWdTY2hlbWF0aWNzKSA9PiB7XG4gICAgaWYgKGNvbmZpZ1NjaGVtYXRpY3NTZXQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihcIkNvbmZpZyBzY2hlbWF0aWNzIGFscmVhZHkgcmVnaXN0ZXJlZFwiKTtcbiAgICB9XG4gICAgY29uZmlnU2NoZW1hdGljc1NldCA9IHRydWU7XG4gICAgc2VsZlJlZ2lzdHJhdGlvbkhvc3Quc2V0Q29uZmlnU2NoZW1hdGljcyhjb25maWdTY2hlbWF0aWNzKTtcbiAgICByZXR1cm4gcGx1Z2luQ29udGV4dDtcbiAgfSxcbiAgd2l0aEdsb2JhbENvbmZpZ1NjaGVtYXRpY3M6IChnbG9iYWxDb25maWdTY2hlbWF0aWNzKSA9PiB7XG4gICAgaWYgKGdsb2JhbENvbmZpZ1NjaGVtYXRpY3NTZXQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihcIkdsb2JhbCBjb25maWcgc2NoZW1hdGljcyBhbHJlYWR5IHJlZ2lzdGVyZWRcIik7XG4gICAgfVxuICAgIGdsb2JhbENvbmZpZ1NjaGVtYXRpY3NTZXQgPSB0cnVlO1xuICAgIHNlbGZSZWdpc3RyYXRpb25Ib3N0LnNldEdsb2JhbENvbmZpZ1NjaGVtYXRpY3MoZ2xvYmFsQ29uZmlnU2NoZW1hdGljcyk7XG4gICAgcmV0dXJuIHBsdWdpbkNvbnRleHQ7XG4gIH0sXG4gIHdpdGhUb29sc1Byb3ZpZGVyOiAodG9vbHNQcm92aWRlcikgPT4ge1xuICAgIGlmICh0b29sc1Byb3ZpZGVyU2V0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoXCJUb29scyBwcm92aWRlciBhbHJlYWR5IHJlZ2lzdGVyZWRcIik7XG4gICAgfVxuICAgIGlmIChwcmVkaWN0aW9uTG9vcEhhbmRsZXJTZXQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihcIlRvb2xzIHByb3ZpZGVyIGNhbm5vdCBiZSB1c2VkIHdpdGggYSBwcmVkaWN0aW9uTG9vcEhhbmRsZXJcIik7XG4gICAgfVxuXG4gICAgdG9vbHNQcm92aWRlclNldCA9IHRydWU7XG4gICAgc2VsZlJlZ2lzdHJhdGlvbkhvc3Quc2V0VG9vbHNQcm92aWRlcih0b29sc1Byb3ZpZGVyKTtcbiAgICByZXR1cm4gcGx1Z2luQ29udGV4dDtcbiAgfSxcbiAgd2l0aEdlbmVyYXRvcjogKGdlbmVyYXRvcikgPT4ge1xuICAgIGlmIChnZW5lcmF0b3JTZXQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihcIkdlbmVyYXRvciBhbHJlYWR5IHJlZ2lzdGVyZWRcIik7XG4gICAgfVxuXG4gICAgZ2VuZXJhdG9yU2V0ID0gdHJ1ZTtcbiAgICBzZWxmUmVnaXN0cmF0aW9uSG9zdC5zZXRHZW5lcmF0b3IoZ2VuZXJhdG9yKTtcbiAgICByZXR1cm4gcGx1Z2luQ29udGV4dDtcbiAgfSxcbn07XG5cbmltcG9ydChcIi4vLi4vc3JjL2luZGV4LnRzXCIpLnRoZW4oYXN5bmMgbW9kdWxlID0+IHtcbiAgcmV0dXJuIGF3YWl0IG1vZHVsZS5tYWluKHBsdWdpbkNvbnRleHQpO1xufSkudGhlbigoKSA9PiB7XG4gIHNlbGZSZWdpc3RyYXRpb25Ib3N0LmluaXRDb21wbGV0ZWQoKTtcbn0pLmNhdGNoKChlcnJvcikgPT4ge1xuICBjb25zb2xlLmVycm9yKFwiRmFpbGVkIHRvIGV4ZWN1dGUgdGhlIG1haW4gZnVuY3Rpb24gb2YgdGhlIHBsdWdpbi5cIik7XG4gIGNvbnNvbGUuZXJyb3IoZXJyb3IpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLGdCQUVhO0FBRmI7QUFBQTtBQUFBO0FBQUEsaUJBQXVDO0FBRWhDLElBQU0sdUJBQW1CLG1DQUF1QixFQUNwRDtBQUFBLE1BQ0M7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLFFBQ0UsYUFBYTtBQUFBLFFBQ2IsTUFBTTtBQUFBLE1BQ1I7QUFBQSxNQUNBO0FBQUEsSUFDRixFQUNDO0FBQUEsTUFDQztBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsUUFDRSxhQUFhO0FBQUEsUUFDYixNQUFNO0FBQUEsUUFDTixhQUFhO0FBQUEsTUFDZjtBQUFBLE1BQ0E7QUFBQSxJQUNGLEVBQ0M7QUFBQSxNQUNDO0FBQUEsTUFDQTtBQUFBLE1BQ0EsRUFBRSxhQUFhLGVBQWUsTUFBTSwwQ0FBMEM7QUFBQSxNQUM5RTtBQUFBLElBQ0YsRUFDQztBQUFBLE1BQ0M7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLFFBQ0UsYUFBYTtBQUFBLFFBQ2IsTUFBTTtBQUFBLE1BQ1I7QUFBQSxNQUNBO0FBQUEsSUFDRixFQUNDO0FBQUEsTUFDQztBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsUUFDRSxhQUFhO0FBQUEsUUFDYixNQUFNO0FBQUEsTUFDUjtBQUFBLE1BQ0E7QUFBQSxJQUNGLEVBQ0M7QUFBQSxNQUNDO0FBQUEsTUFDQTtBQUFBLE1BQ0EsRUFBRSxhQUFhLHFCQUFxQixNQUFNLDZCQUE2QjtBQUFBLE1BQ3ZFO0FBQUEsSUFDRixFQUNDO0FBQUEsTUFDQztBQUFBLE1BQ0E7QUFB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QUFNLElBQUksTUFBTSxtQ0FBbUM7QUFBQSxJQUNyRDtBQUNBLFFBQUksMEJBQTBCO0FBQzVCLFlBQU0sSUFBSSxNQUFNLDREQUE0RDtBQUFBLElBQzlFO0FBRUEsdUJBQW1CO0FBQ25CLHlCQUFxQixpQkFBaUJBLGNBQWE7QUFDbkQsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUNBLGVBQWUsQ0FBQyxjQUFjO0FBQzVCLFFBQUksY0FBYztBQUNoQixZQUFNLElBQUksTUFBTSw4QkFBOEI7QUFBQSxJQUNoRDtBQUVBLG1CQUFlO0FBQ2YseUJBQXFCLGFBQWEsU0FBUztBQUMzQyxXQUFPO0FBQUEsRUFDVDtBQUNGO0FBRUEsd0RBQTRCLEtBQUssT0FBTUMsWUFBVTtBQUMvQyxTQUFPLE1BQU1BLFFBQU8sS0FBSyxhQUFhO0FBQ3hDLENBQUMsRUFBRSxLQUFLLE1BQU07QUFDWix1QkFBcUIsY0FBYztBQUNyQyxDQUFDLEVBQUUsTUFBTSxDQUFDLFVBQVU7QUFDbEIsVUFBUSxNQUFNLG9EQUFvRDtBQUNsRSxVQUFRLE1BQU0sS0FBSztBQUNyQixDQUFDOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcHJvbWlzZXMiLCAiaW1wb3J0X25vZGVfcGF0aCIsICJpbXBvcnRfbm9kZV9mcyIsICJzeXMiLCAiaW1wb3J0X3NkayIsICJpbXBvcnRfcHJvbWlzZXMiLCAiaW1wb3J0X25vZGVfcGF0aCIsICJpbXBvcnRfbm9kZV9mcyIsICJCVU5ETEVEX1NLSUxMUyIsICJyZXMiLCAidGV4dCIsICJjbGllbnQiLCAiaW1wb3J0X3NkayIsICJpbXBvcnRfcHJvbWlzZXMiLCAiaW1wb3J0X25vZGVfcGF0aCIsICJpbXBvcnRfbm9kZV9mcyIsICJpbXBvcnRfc2RrIiwgInByZXByb2Nlc3MiLCAiY29uZmlnU2NoZW1hdGljcyIsICJ0b29sc1Byb3ZpZGVyIiwgIm1vZHVsZSJdCn0K
