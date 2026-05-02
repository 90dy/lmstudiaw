import { resolve, isAbsolute, relative, join } from "node:path";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

export function resolveWorkdir(pluginCwd: string, configured: string): string {
  return configured && configured.trim() ? configured : pluginCwd;
}

export function safeJoin(base: string, sub?: string): string | null {
  const target = sub ? (isAbsolute(sub) ? sub : resolve(base, sub)) : base;
  const rel = relative(base, target);
  if (rel.startsWith("..") || isAbsolute(rel)) return null;
  return target;
}

export function agentDir(workdir: string): string {
  return join(workdir, ".agent");
}

export async function ensureAgentDir(workdir: string): Promise<string> {
  const dir = agentDir(workdir);
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });
  return dir;
}
