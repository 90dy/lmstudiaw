import {
  tool,
  Tool,
  ToolsProviderController,
  Chat,
} from "@lmstudio/sdk";
import { z } from "zod";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, mkdir, readdir, stat, appendFile } from "node:fs/promises";
import { join, dirname, relative } from "node:path";
import { existsSync } from "node:fs";
import { configSchematics } from "./configSchematics";
import { resolveWorkdir, safeJoin, ensureAgentDir, agentDir } from "./paths";
import { loadMdDir } from "./registry";

const execAsync = promisify(exec);
const PPLX_BASE = "https://api.perplexity.ai";
const BUNDLED_SKILLS = join(__dirname, "..", "skills");

export async function toolsProvider(ctl: ToolsProviderController): Promise<Tool[]> {
  const cfg = ctl.getPluginConfig(configSchematics);
  const workdir = resolveWorkdir(ctl.getWorkingDirectory(), cfg.get("workdir") as string);
  await ensureAgentDir(workdir);

  const apiKey = (cfg.get("perplexityApiKey") as string) || "";
  const sonarModel = (cfg.get("sonarModel") as string) || "sonar-pro";
  const enableShell = cfg.get("enableShell") as boolean;
  const shellTimeoutMs = (cfg.get("shellTimeoutMs") as number) || 120000;
  const skillsDir = (cfg.get("skillsDir") as string) || BUNDLED_SKILLS;
  const subagentModelKey = (cfg.get("subagentModel") as string) || "";

  const tools: Tool[] = [];

  // ============================================================
  // WEB
  // ============================================================
  tools.push(
    tool({
      name: "web_search",
      description:
        "Search the web. Uses Perplexity Search API if API key is set, otherwise DuckDuckGo. Returns ranked results.",
      parameters: {
        query: z.string(),
        max_results: z.number().int().min(1).max(20).optional().default(8),
      },
      implementation: async ({ query, max_results }, { status, warn, signal }) => {
        status(`Searching: ${query}`);
        try {
          if (apiKey) {
            const res = await fetch(`${PPLX_BASE}/search`, {
              method: "POST",
              signal,
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
              body: JSON.stringify({ query, max_results }),
            });
            if (!res.ok) return `Error: ${res.status} ${await res.text()}`;
            const data: any = await res.json();
            return {
              source: "perplexity",
              results: (data.results || []).map((r: any) => ({
                title: r.title,
                url: r.url,
                snippet: r.snippet ?? r.content ?? "",
              })),
            };
          }
          // DuckDuckGo fallback
          const url = new URL("https://duckduckgo.com/html/");
          url.searchParams.set("q", query);
          const res = await fetch(url.toString(), { signal, headers: ddgHeaders() });
          if (!res.ok) return `Error: ${res.status}`;
          const html = await res.text();
          const links: { title: string; url: string }[] = [];
          const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
          let m;
          while ((m = re.exec(html)) && links.length < max_results) {
            const u = decodeDdg(m[1]);
            const t = stripHtml(m[2]);
            if (u && !links.some((x) => x.url === u)) links.push({ title: t, url: u });
          }
          return { source: "duckduckgo", results: links };
        } catch (e: any) {
          warn(e.message);
          return `Error: ${e.message}`;
        }
      },
    }),
  );

  tools.push(
    tool({
      name: "sonar_answer",
      description:
        "Ask Perplexity Sonar a question; returns a web-grounded answer with citations. Requires API key.",
      parameters: {
        question: z.string(),
        recency: z.enum(["hour", "day", "week", "month", "year"]).optional(),
      },
      implementation: async ({ question, recency }, { status, signal }) => {
        if (!apiKey) return "Error: No PERPLEXITY API key configured.";
        status("Calling Sonar...");
        const body: any = {
          model: sonarModel,
          messages: [{ role: "user", content: question }],
        };
        if (recency) body.search_recency_filter = recency;
        const res = await fetch(`${PPLX_BASE}/chat/completions`, {
          method: "POST",
          signal,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify(body),
        });
        if (!res.ok) return `Error: ${res.status} ${await res.text()}`;
        const data: any = await res.json();
        return {
          answer: data.choices?.[0]?.message?.content ?? "",
          citations: data.citations ?? data.search_results ?? [],
        };
      },
    }),
  );

  tools.push(
    tool({
      name: "fetch_url",
      description: "Fetch a URL; HTML is stripped to text.",
      parameters: {
        url: z.string().url(),
        max_chars: z.number().int().min(500).max(200000).optional().default(40000),
      },
      implementation: async ({ url, max_chars }, { status, signal }) => {
        status(`Fetching ${url}`);
        const res = await fetch(url, { signal, headers: ddgHeaders() });
        if (!res.ok) return `Error: ${res.status} ${res.statusText}`;
        const ct = res.headers.get("content-type") || "";
        const raw = await res.text();
        const text = ct.includes("html") ? stripHtml(raw) : raw;
        return { url, content: text.slice(0, max_chars), truncated: text.length > max_chars };
      },
    }),
  );

  // ============================================================
  // FILESYSTEM
  // ============================================================
  tools.push(
    tool({
      name: "read_file",
      description: "Read a UTF-8 file from the working directory.",
      parameters: {
        path: z.string(),
        offset: z.number().int().min(0).optional().describe("Start line (1-based)"),
        limit: z.number().int().min(1).max(50000).optional(),
      },
      implementation: async ({ path, offset, limit }) => {
        const p = safeJoin(workdir, path);
        if (!p) return `Error: path '${path}' escapes workdir`;
        try {
          const content = await readFile(p, "utf-8");
          if (!offset && !limit) return { path, content };
          const lines = content.split("\n");
          const start = Math.max(0, (offset ?? 1) - 1);
          const end = limit ? start + limit : lines.length;
          return {
            path,
            content: lines.slice(start, end).join("\n"),
            from_line: start + 1,
            to_line: Math.min(end, lines.length),
            total_lines: lines.length,
          };
        } catch (e: any) {
          return `Error: ${e.message}`;
        }
      },
    }),
  );

  tools.push(
    tool({
      name: "write_file",
      description: "Write a file (creates parents). Overwrites.",
      parameters: { path: z.string(), content: z.string() },
      implementation: async ({ path, content }, { status }) => {
        const p = safeJoin(workdir, path);
        if (!p) return `Error: path escapes workdir`;
        await mkdir(dirname(p), { recursive: true });
        await writeFile(p, content, "utf-8");
        status(`Wrote ${path} (${content.length} bytes)`);
        return { path, bytes: content.length, ok: true };
      },
    }),
  );

  tools.push(
    tool({
      name: "edit_file",
      description:
        "Replace `old_string` with `new_string` in a file. `old_string` must be unique unless `replace_all` is true.",
      parameters: {
        path: z.string(),
        old_string: z.string(),
        new_string: z.string(),
        replace_all: z.boolean().optional().default(false),
      },
      implementation: async ({ path, old_string, new_string, replace_all }) => {
        const p = safeJoin(workdir, path);
        if (!p) return `Error: path escapes workdir`;
        if (!existsSync(p)) return `Error: file not found: ${path}`;
        const cur = await readFile(p, "utf-8");
        if (replace_all) {
          const out = cur.split(old_string).join(new_string);
          if (out === cur) return "Error: old_string not found";
          await writeFile(p, out, "utf-8");
          return { path, replacements: cur.split(old_string).length - 1, ok: true };
        }
        const idx = cur.indexOf(old_string);
        if (idx < 0) return "Error: old_string not found";
        if (cur.indexOf(old_string, idx + 1) >= 0)
          return "Error: old_string is not unique. Pass replace_all=true or expand the snippet.";
        await writeFile(p, cur.slice(0, idx) + new_string + cur.slice(idx + old_string.length), "utf-8");
        return { path, ok: true };
      },
    }),
  );

  tools.push(
    tool({
      name: "list_dir",
      description: "List directory contents.",
      parameters: { path: z.string().optional().default(".") },
      implementation: async ({ path }) => {
        const p = safeJoin(workdir, path);
        if (!p) return "Error: escapes workdir";
        const entries = await readdir(p, { withFileTypes: true });
        return {
          path,
          entries: await Promise.all(
            entries.map(async (e) => {
              const full = join(p, e.name);
              let size = 0;
              try { size = (await stat(full)).size; } catch {}
              return {
                name: e.name,
                type: e.isDirectory() ? "dir" : e.isFile() ? "file" : "other",
                size,
              };
            }),
          ),
        };
      },
    }),
  );

  tools.push(
    tool({
      name: "glob",
      description: "Match files by glob (e.g. '**/*.ts'). Returns relative paths.",
      parameters: { pattern: z.string(), cwd: z.string().optional() },
      implementation: async ({ pattern, cwd }, { status }) => {
        const base = safeJoin(workdir, cwd);
        if (!base) return "Error: cwd escapes workdir";
        const out: string[] = [];
        await walk(base, async (full) => {
          const rel = relative(base, full);
          if (matchGlob(rel, pattern)) out.push(rel);
        });
        status(`Matched ${out.length}`);
        return { pattern, matches: out.slice(0, 1000), count: out.length };
      },
    }),
  );

  tools.push(
    tool({
      name: "grep",
      description: "Search file contents with a regex.",
      parameters: {
        pattern: z.string(),
        path: z.string().optional().default("."),
        glob: z.string().optional(),
        ignore_case: z.boolean().optional(),
        max_results: z.number().int().min(1).max(2000).optional().default(200),
      },
      implementation: async ({ pattern, path, glob, ignore_case, max_results }) => {
        const base = safeJoin(workdir, path);
        if (!base) return "Error: escapes workdir";
        const re = new RegExp(pattern, ignore_case ? "i" : "");
        const hits: { file: string; line: number; text: string }[] = [];
        await walk(base, async (full) => {
          const rel = relative(workdir, full);
          if (glob && !matchGlob(rel, glob)) return;
          try {
            const content = await readFile(full, "utf-8");
            const lines = content.split("\n");
            for (let i = 0; i < lines.length && hits.length < max_results; i++) {
              if (re.test(lines[i])) hits.push({ file: rel, line: i + 1, text: lines[i].slice(0, 300) });
            }
          } catch {}
        });
        return { pattern, count: hits.length, hits };
      },
    }),
  );

  // ============================================================
  // SHELL
  // ============================================================
  if (enableShell) {
    tools.push(
      tool({
        name: "shell_exec",
        description: "Run a shell command (bash) in workdir. Returns stdout/stderr.",
        parameters: {
          command: z.string(),
          cwd: z.string().optional(),
          timeout_ms: z.number().int().optional(),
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
              shell: "/bin/bash",
            });
            return { stdout, stderr, ok: true };
          } catch (e: any) {
            warn(e.message);
            return { stdout: e.stdout ?? "", stderr: e.stderr ?? e.message, ok: false, code: e.code };
          }
        },
      }),
    );
  }

  // ============================================================
  // TODOS
  // ============================================================
  tools.push(
    tool({
      name: "todo_write",
      description:
        "Create or replace the todo list. Each item: { description: string, status?: 'pending'|'in_progress'|'completed' }.",
      parameters: {
        todos: z.array(
          z.object({
            description: z.string(),
            status: z.enum(["pending", "in_progress", "completed"]).optional().default("pending"),
          }),
        ),
      },
      implementation: async ({ todos }) => {
        const f = join(agentDir(workdir), "todos.json");
        await writeFile(f, JSON.stringify(todos, null, 2), "utf-8");
        return { count: todos.length, ok: true };
      },
    }),
  );

  tools.push(
    tool({
      name: "todo_read",
      description: "Read the current todo list.",
      parameters: {},
      implementation: async () => {
        const f = join(agentDir(workdir), "todos.json");
        if (!existsSync(f)) return { todos: [] };
        try { return { todos: JSON.parse(await readFile(f, "utf-8")) }; }
        catch { return { todos: [] }; }
      },
    }),
  );

  // ============================================================
  // MEMORY
  // ============================================================
  tools.push(
    tool({
      name: "memory_write",
      description: "Append a durable fact to agent memory (kept across sessions in .agent/memory.md).",
      parameters: { fact: z.string() },
      implementation: async ({ fact }) => {
        const f = join(agentDir(workdir), "memory.md");
        await appendFile(f, `- ${new Date().toISOString().slice(0, 10)}: ${fact}\n`, "utf-8");
        return { ok: true };
      },
    }),
  );

  tools.push(
    tool({
      name: "memory_read",
      description: "Read the agent memory.",
      parameters: {},
      implementation: async () => {
        const f = join(agentDir(workdir), "memory.md");
        if (!existsSync(f)) return { memory: "" };
        return { memory: await readFile(f, "utf-8") };
      },
    }),
  );

  // ============================================================
  // SKILLS
  // ============================================================
  tools.push(
    tool({
      name: "load_skill",
      description:
        "Load the full instructions for a named skill. Use the names listed in the system prompt.",
      parameters: { name: z.string() },
      implementation: async ({ name }) => {
        const skills = await loadMdDir(skillsDir);
        const s = skills.find((x) => x.name === name);
        if (!s) return `Error: skill '${name}' not found. Available: ${skills.map((x) => x.name).join(", ")}`;
        return { name: s.name, description: s.description, instructions: s.body };
      },
    }),
  );

  // ============================================================
  // SUBAGENT
  // ============================================================
  tools.push(
    tool({
      name: "subagent",
      description:
        "Spawn a subagent (separate context) to handle an independent subtask. Pass a focused objective. Returns its final answer. Useful for research, large reads, or anything that would clutter main context.",
      parameters: {
        objective: z.string(),
        max_turns: z.number().int().min(1).max(50).optional().default(20),
      },
      implementation: async ({ objective, max_turns }, { status, warn, signal }) => {
        status("Spawning subagent...");
        try {
          const client = ctl.client;
          const model = subagentModelKey
            ? await client.llm.model(subagentModelKey)
            : await client.llm.model();

          const chat = Chat.empty();
          chat.append(
            "system",
            "You are a focused subagent. Use tools to complete the objective; respond ONLY with the final answer when done.",
          );
          chat.append("user", objective);

          // Subagent gets a small safe toolkit only.
          const subTools = tools.filter((t: any) =>
            ["web_search", "fetch_url", "read_file", "list_dir", "glob", "grep"].includes(t.name),
          );

          let answer = "";
          await model.act(chat, subTools as any, {
            signal,
            maxPredictionRounds: max_turns,
            onMessage: (m: any) => {
              if (m.getRole?.() === "assistant") answer = m.getText?.() || answer;
            },
          });
          return { answer };
        } catch (e: any) {
          warn(e.message);
          return `Error: ${e.message}`;
        }
      },
    }),
  );

  return tools;
}

// =====================================================================
// helpers
// =====================================================================

async function walk(dir: string, fn: (full: string) => Promise<void>) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      if (e.name === "node_modules" || e.name === ".git" || e.name === ".agent") continue;
      const full = join(dir, e.name);
      if (e.isDirectory()) await walk(full, fn);
      else if (e.isFile()) await fn(full);
    }
  } catch {}
}

function matchGlob(path: string, pattern: string): boolean {
  // Tiny glob: ** -> .*, * -> [^/]*, ? -> [^/]
  const re =
    "^" +
    pattern
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*\*\//g, "(?:.*/)?")
      .replace(/\*\*/g, ".*")
      .replace(/\*/g, "[^/]*")
      .replace(/\?/g, "[^/]") +
    "$";
  return new RegExp(re).test(path.split("\\").join("/"));
}

function ddgHeaders() {
  return {
    "User-Agent":
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0 Safari/537.36",
    Accept: "text/html,*/*;q=0.8",
  };
}

function decodeDdg(href: string): string | null {
  try {
    if (href.startsWith("//")) href = "https:" + href;
    const u = new URL(href);
    const real = u.searchParams.get("uddg");
    return real ? decodeURIComponent(real) : href;
  } catch {
    return null;
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
