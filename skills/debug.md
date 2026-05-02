---
name: debug
description: Systematic debugging of failing code or systems.
---

# Debug skill

## Loop
1. **Reproduce** — `shell_exec` the failing command verbatim. Capture full stderr.
2. **Localize** — `grep` the error message in the codebase + dependencies.
3. **Hypothesize** — state the smallest possible cause.
4. **Test the hypothesis** — minimal change with `edit_file`; rerun.
5. **Repeat** until green.

## Rules
- Change ONE thing at a time.
- After fixing, write a regression test if possible.
- Record the root cause in `memory_write` so future sessions know.
