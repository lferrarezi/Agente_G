# Agente G Read-Only MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a VSCode extension that scans markdown-based agents, skills, and tools, then displays their relationships in a read-only graph.

**Architecture:** Markdown files remain the source of truth. A TypeScript core scans workspace files, parses frontmatter and references, builds a graph model, and exposes diagnostics. The VSCode extension layer wires commands, webview rendering, and file-opening interactions.

**Tech Stack:** VSCode Extension API, TypeScript, gray-matter, Cytoscape.js, Vitest, ESLint, vsce.

---

### Task 1: Extension Skeleton

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `eslint.config.mjs`
- Create: `.gitignore`
- Create: `.vscodeignore`

- [x] Define extension metadata, commands, configuration, scripts, and release packaging.
- [x] Configure strict TypeScript, linting, test tooling, and package ignores.

### Task 2: Core Graph Model and Parser

**Files:**
- Create: `src/core/types.ts`
- Create: `src/core/markdownParser.ts`
- Create: `src/core/graphBuilder.ts`
- Test: `test/markdownParser.test.ts`
- Test: `test/graphBuilder.test.ts`

- [x] Parse YAML frontmatter from `.agent.md`, `SKILL.md`, and generic markdown descriptors.
- [x] Normalize agent, skill, tool, gate, and document node types.
- [x] Extract `tools` and `handoffs` into graph edges.
- [x] Detect duplicate names, missing handoff targets, and orphan nodes.

### Task 3: Workspace Scanner and Diagnostics

**Files:**
- Create: `src/extension/workspaceScanner.ts`
- Create: `src/extension/diagnostics.ts`

- [x] Read configured globs with a max-file guard.
- [x] Convert graph warnings into VSCode diagnostics against source files.

### Task 4: Graph Webview

**Files:**
- Create: `src/webview/renderGraphHtml.ts`
- Create: `src/extension/graphPanel.ts`

- [x] Render an interactive graph with Cytoscape.js.
- [x] Support node filtering, summary metrics, edge labels, and click-to-open-file.
- [x] Keep the webview read-only: no file mutation from graph interactions.

### Task 5: Extension Activation

**Files:**
- Create: `src/extension/index.ts`

- [x] Register `Agente G: Open Agent Graph`.
- [x] Register `Agente G: Refresh Agent Graph`.
- [x] Reuse an existing graph panel when possible.

### Task 6: Documentation and Release

**Files:**
- Create: `README.md`
- Create: `CHANGELOG.md`
- Create: `LICENSE`
- Create: `docs/decisions/0001-read-only-mvp.md`

- [x] Document scope, commands, configuration, and development workflow.
- [x] Record the read-only MVP decision.
- [x] Run lint, tests, compile, and package a `.vsix` release artifact.
