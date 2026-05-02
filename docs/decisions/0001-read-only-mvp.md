# Decision 0001: Read-Only MVP

Date: 2026-05-02

## Status

Accepted.

## Context

Agente G should improve visibility and management of markdown-defined agents, skills, and tools without replacing the native editor in VSCode, VSCodium, or Antigravity.

## Decision

The first release is read-only. It scans markdown files, extracts metadata, builds a graph, shows diagnostics, and opens source files from graph nodes. It does not edit, rename, generate, or rewrite markdown files.

## Consequences

- Lower implementation risk.
- Markdown remains the source of truth.
- The first release can focus on graph usefulness, parser quality, and performance.
- Template-based creation can be added later after the graph model proves useful.
