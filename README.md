# Agente G

Agente G is a read-only VSCode extension for visualizing markdown-based agents, skills, and tools as a graph.

It keeps `.md` files as the source of truth. The graph helps you understand orchestration flows, handoffs, tools, skills, gates, and broken references without replacing the native editor in VSCode, VSCodium, or Antigravity.

## Features

- Scans markdown artifacts from configurable workspace globs.
- Parses YAML frontmatter from `.agent.md`, `SKILL.md`, and related markdown docs.
- Builds a graph with agents, skills, tools, gates, docs, and relationships.
- Opens source markdown files when you click a graph node.
- Reports duplicate nodes, missing handoff/tool/skill targets, and orphan nodes through VSCode diagnostics.
- Runs entirely read-only in the first release.

## Commands

- `Agente G: Open Agent Graph`
- `Agente G: Refresh Agent Graph`

## Configuration

```json
{
  "agenteG.scanGlobs": [
    ".agents/**/*.md",
    "agents/**/*.md",
    "skills/**/SKILL.md",
    ".claude/**/skills/**/SKILL.md"
  ],
  "agenteG.maxFiles": 1000
}
```

## Supported metadata

Agente G reads common frontmatter fields:

```yaml
---
name: workflow-router
description: Routes workflow decisions.
group: 01-orchestration
role_type: orchestrator
tools:
  - codebase
  - search
handoffs:
  - quality-gate-controller
skills:
  - mempack-compress
---
```

Markdown links to other `.md` files are also shown as `references` edges when the target is scanned.

## Development

```bash
npm install
npm run check
npm run package
```

The packaged extension is emitted as `agente-g-0.1.0.vsix`.

## Scope

Release `0.1.0` is intentionally read-only. Creation templates, visual editing, and AI-assisted generation are deferred until the graph model proves useful.
