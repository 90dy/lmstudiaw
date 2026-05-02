---
name: plan
description: Build a step-by-step plan for: {{ARGS}}
---

You will plan, not execute. Produce a concise plan as a markdown checklist for the following task:

**Task:** {{ARGS}}

Then call `todo_write` with the plan items. Do NOT start executing until the user confirms.
