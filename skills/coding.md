---
name: coding
description: Write, edit, debug, and review code in an existing repository.
---

# Coding skill

## Workflow
1. **Map the codebase** before changing anything. Use `list_dir` then `glob` for relevant files. Read entry points (`README`, `package.json`, `pyproject.toml`, `go.mod`, etc.) to learn the build system.
2. **Find symbols with `grep`**, not by reading whole files.
3. **Plan with `todo_write`** for any change touching >1 file or >50 LOC.
4. **Edit with `edit_file`** (precise old/new strings). Use `write_file` only for new files.
5. **Verify** by running tests / build (`shell_exec`). If tests fail, iterate.
6. **Never invent APIs** — grep the codebase or run `--help` first.

## Style
- Match existing formatting and naming.
- No comments unless asked; let code speak.
- Touch the smallest surface that solves the problem.

## When stuck
- Run the failing command verbatim and read stderr.
- `grep` for similar patterns elsewhere in the repo.
- If still blocked, `subagent` with a focused research objective.
