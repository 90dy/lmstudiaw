---
name: review
description: Code review / PR review with structured feedback.
---

# Review skill

## Output structure
1. **Summary** — what the change does, in one paragraph.
2. **Blocking issues** — bugs, security, breaking changes. Each with file:line.
3. **Suggestions** — non-blocking nits and refactors.
4. **Tests** — coverage gaps.

## How to gather
- `shell_exec git diff <base>..HEAD --stat` then `git diff <base>..HEAD`.
- `grep` for affected symbols across the repo to catch downstream callers.
- Run tests if `shell_exec npm test` / `pytest` / `go test ./...` is available.
