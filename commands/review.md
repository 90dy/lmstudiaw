---
name: review
description: Review the current diff or a specific file.
---

Load the `review` skill via `load_skill` and produce a structured review for:

**Target:** {{ARGS}}

If the target is a diff, run `git diff` via `shell_exec`. If it's a file path, `read_file` it.
