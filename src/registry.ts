// Loads slash-commands and skills from disk (markdown files with optional YAML frontmatter).
import { readdir, readFile } from "node:fs/promises";
import { join, basename, extname } from "node:path";
import { existsSync } from "node:fs";

export interface MdEntry {
  name: string;
  description: string;
  body: string;
  frontmatter: Record<string, string>;
  path: string;
}

function parseFrontmatter(src: string): { fm: Record<string, string>; body: string } {
  if (!src.startsWith("---")) return { fm: {}, body: src };
  const end = src.indexOf("\n---", 3);
  if (end < 0) return { fm: {}, body: src };
  const head = src.slice(3, end).trim();
  const body = src.slice(end + 4).replace(/^\s*\n/, "");
  const fm: Record<string, string> = {};
  for (const line of head.split("\n")) {
    const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (m) fm[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
  }
  return { fm, body };
}

export async function loadMdDir(dir: string): Promise<MdEntry[]> {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  const out: MdEntry[] = [];
  for (const e of entries) {
    if (!e.isFile() || extname(e.name) !== ".md") continue;
    const path = join(dir, e.name);
    const raw = await readFile(path, "utf-8");
    const { fm, body } = parseFrontmatter(raw);
    const name = fm.name || basename(e.name, ".md");
    const description = fm.description || firstLine(body) || "";
    out.push({ name, description, body, frontmatter: fm, path });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

function firstLine(s: string): string {
  const line = s.split("\n").find((l) => l.trim().length > 0) || "";
  return line.replace(/^#+\s*/, "").trim();
}
