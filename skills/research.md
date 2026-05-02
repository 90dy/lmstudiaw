---
name: research
description: Multi-source web research with citations.
---

# Research skill

## Workflow
1. Decompose the question into 2-5 sub-queries.
2. For each, call `web_search`. Pick the 3-5 most authoritative results.
3. Use `fetch_url` to read primary sources. Don't trust snippets alone.
4. For broad/news questions, prefer `sonar_answer` for built-in citations.
5. Cross-check disagreements between sources.
6. Synthesize a structured answer:
   - **TL;DR** (2-3 lines)
   - **Findings** (bullets, each with inline `[source](url)`)
   - **Open questions** (if any)

## Heuristics
- Prefer .gov / .edu / official docs / first-party blogs > listicles.
- For time-sensitive: include date in query, set `recency` on `sonar_answer`.
- For deep dives across many entities, parallelize with `subagent` per entity.

## Citations
Always cite inline as `[publisher](url)`. Never quote without a link.
