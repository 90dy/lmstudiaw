import { createConfigSchematics } from "@lmstudio/sdk";

export const configSchematics = createConfigSchematics()
  .field(
    "workdir",
    "string",
    {
      displayName: "Working directory",
      hint: "Absolute path. Empty = plugin working dir. Computer tools are sandboxed here.",
    },
    "",
  )
  .field(
    "perplexityApiKey",
    "string",
    {
      displayName: "Perplexity API Key (optional)",
      hint: "If set, web_search uses Perplexity Sonar. Otherwise uses DuckDuckGo (no key).",
      isProtected: true,
    },
    "",
  )
  .field(
    "sonarModel",
    "string",
    { displayName: "Sonar model", hint: "sonar | sonar-pro | sonar-reasoning-pro" },
    "sonar-pro",
  )
  .field(
    "skillsDir",
    "string",
    {
      displayName: "Skills directory",
      hint: "Folder with skill .md files. Empty = use bundled skills/ folder.",
    },
    "",
  )
  .field(
    "commandsDir",
    "string",
    {
      displayName: "Commands directory",
      hint: "Folder with slash command .md files. Empty = use bundled commands/ folder.",
    },
    "",
  )
  .field(
    "enableShell",
    "boolean",
    { displayName: "Enable shell_exec", hint: "Disable for safer sandbox." },
    true,
  )
  .field(
    "shellTimeoutMs",
    "numeric",
    { displayName: "Shell timeout (ms)", min: 1000, max: 600000, int: true },
    120000,
  )
  .field(
    "subagentModel",
    "string",
    {
      displayName: "Subagent model key",
      hint: "Empty = current model. Use a model identifier from `lms ls`.",
    },
    "",
  )
  .build();
