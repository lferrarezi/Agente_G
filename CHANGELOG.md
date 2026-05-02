# Changelog

## 0.2.0 - 2026-05-02

- Added Agente G Activity Bar sidebar with Agents, Skills, Tools, MCPs, and Warnings sections.
- Added file watchers for automatic sidebar refresh.
- Added agent and skill creation from templates.
- Added duplicate, copy between `.agents` and `.claude`, delete confirmation, and status toggle actions for agents and skills.
- Added MCP server listing, creation, and enable/disable toggling for local MCP configs.
- Added `.agentgpack` and `.claudepack` export/import support.
- Added configurable default creation location and registry reference URLs.

## 0.1.3 - 2026-05-02

- Added an editor title bar button for Markdown files to open the Agente G graph without using the command palette.
- Added command icons and categories for a clearer VSCode UI.

## 0.1.2 - 2026-05-02

- Bundled the extension host code so runtime dependencies are included in the VSIX.
- Fixed command activation failure that could surface as `command 'agenteG.openGraph' not found`.

## 0.1.1 - 2026-05-02

- Updated README to Brazilian Portuguese with italic English translations after each paragraph or section block.
- Added extension author metadata: Luiz A A Ferrarezi.

## 0.1.0 - 2026-05-02

- Initial read-only MVP.
- Added markdown scanner for agents, skills, tools, gates, and docs.
- Added interactive Cytoscape graph webview.
- Added click-to-open source files.
- Added diagnostics for duplicates, missing targets, and orphan nodes.
- Added TypeScript build, Vitest unit tests, ESLint, and VSIX packaging.
