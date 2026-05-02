# lmstudio-agent

State-of-the-art agent plugin for LM Studio — Claude Code + Perplexity Computer style.

## Features

- **Slash commands** (`/plan`, `/research`, `/code`, `/debug`, `/review`, `/k8s`, `/explain`, `/remember`, …) loaded from `commands/*.md`. Drop your own.
- **Skills** (markdown playbooks the model loads on demand via `load_skill`): `coding`, `research`, `debug`, `devops`, `review`. Drop your own in `skills/*.md`.
- **Subagents** — model can spawn focused subagents (`subagent` tool) for research / large reads, isolating context.
- **Persistent todos** (`todo_write` / `todo_read`) — auto-injected into every system prompt. Visible via `/todos`.
- **Persistent memory** — `memory_write` / `memory_read`, surfaced in system prompt. Inspect with `/memory`, wipe with `/clear-memory`.
- **Web** — `web_search` (Perplexity Sonar if API key, DuckDuckGo otherwise), `fetch_url`, `sonar_answer`.
- **Computer** — `read_file`, `write_file`, `edit_file`, `list_dir`, `glob`, `grep`, `shell_exec`. All sandboxed to a working directory.
- Auto-injected **system prompt** with operating principles, skills index, current memory & todos.

## Setup

```bash
cd lmstudio-agent
npm install
lms dev
```

In LM Studio → Plugins → `90dy/agent` config:

| Field | Default | Purpose |
|---|---|---|
| `workdir` | plugin cwd | Sandbox root for all fs / shell tools |
| `perplexityApiKey` | (empty) | Optional. Enables Sonar; otherwise DuckDuckGo |
| `sonarModel` | `sonar-pro` | `sonar` / `sonar-pro` / `sonar-reasoning-pro` |
| `skillsDir` | bundled | Override skills folder |
| `commandsDir` | bundled | Override commands folder |
| `enableShell` | true | Disable for safer sandbox |
| `subagentModel` | (current) | Model identifier used by `subagent` tool |

## Use

Pick a tool-calling model (Qwen3, Llama 3.1+, Mistral-Large, etc.). Then in any chat:

```
/plan migrate the auth module from JWT to OAuth2
/research best Kubernetes ingress in 2026 for multi-cluster
/code add a /healthz endpoint to the express app
/debug "ECONNREFUSED" when running pnpm test
/review HEAD~3..HEAD
/k8s why is the argocd-server pod CrashLoopBackOff
/remember the production cluster is k0s on Hetzner CCX23
```

Or just type a free-form request — the system prompt nudges the model to plan, use skills, and call tools.

## Add your own skill

Drop a `skills/<name>.md`:

```md
---
name: my-skill
description: Short summary the model sees in the index.
---

# My skill

(detailed instructions here — workflow, heuristics, output format)
```

Reload (`lms dev` watches automatically).

## Add your own slash command

Drop a `commands/<name>.md`:

```md
---
name: deploy
description: Deploy the current branch to staging.
---

Use the devops skill via `load_skill` and deploy this branch:

**Branch:** {{ARGS}}
```

Now `/deploy main` works.

## Files persist in `<workdir>/.agent/`

- `memory.md` — long-term facts
- `todos.json` — current task list

## Publish

```bash
lms push
```
