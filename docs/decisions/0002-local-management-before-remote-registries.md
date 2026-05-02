# Decision 0002: Local Management Before Remote Registries

Date: 2026-05-02

## Status

Accepted.

## Context

Agente G is evolving toward Agent Studio-like management: sidebar navigation, creation actions, MCP management, and import/export. Remote skill and MCP registries are useful, but auto-installing remote content introduces supply-chain, review, and trust concerns.

## Decision

Release 0.2.0 implements local management first. It can read and write local markdown and MCP JSON files through explicit user commands. It documents registry URLs as settings, but does not browse or install remote content automatically.

## Consequences

- The release delivers high-value local workflows with lower risk.
- Markdown and JSON files remain inspectable sources of truth.
- Future registry support can be added with preview, trust prompts, and provenance metadata.
