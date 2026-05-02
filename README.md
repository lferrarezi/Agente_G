# Agente G

Agente G é uma extensão para VSCode, VSCodium e Antigravity que gerencia e visualiza agentes, skills, tools e servidores MCP definidos em arquivos locais.

*Agente G is an extension for VSCode, VSCodium, and Antigravity that manages and visualizes locally defined agents, skills, tools, and MCP servers.*

Autor: Luiz A A Ferrarezi.

*Author: Luiz A A Ferrarezi.*

Ela mantém `.md` e `mcp.json` como fonte da verdade. A extensão facilita navegação, criação assistida, status, cópia entre locais, import/export e visualização em grafo sem substituir o editor padrão.

*It keeps `.md` and `mcp.json` as the source of truth. The extension improves navigation, assisted creation, status handling, cross-location copies, import/export, and graph visualization without replacing the standard editor.*

## Acesso rápido

Use o ícone do Agente G na Activity Bar para abrir a sidebar. Em arquivos Markdown, use também o botão do Agente G no topo do editor para abrir o grafo.

*Use the Agente G icon in the Activity Bar to open the sidebar. In Markdown files, you can also use the Agente G button in the editor title bar to open the graph.*

## Funcionalidades

- Sidebar com seções para Agents, Skills, Tools, MCPs e Warnings.
- Grafo interativo com agents, skills, tools, gates, docs e MCPs.
- Criação de agents e skills por template mínimo.
- Duplicação, cópia entre `.agents` e `.claude`, delete com confirmação e toggle `status: active/inactive`.
- Leitura e criação de servidores MCP em `.vscode/mcp.json`.
- Toggle de servidores MCP por campo `enabled`.
- Export/import de packs `.agentgpack` ou `.claudepack`.
- Watchers para atualizar a sidebar quando arquivos mudam fora da extensão.

*Features*

*- Sidebar sections for Agents, Skills, Tools, MCPs, and Warnings.*
*- Interactive graph with agents, skills, tools, gates, docs, and MCPs.*
*- Agent and skill creation from minimal templates.*
*- Duplication, copy between `.agents` and `.claude`, delete confirmation, and `status: active/inactive` toggling.*
*- MCP server reading and creation in `.vscode/mcp.json`.*
*- MCP server toggling through the `enabled` field.*
*- `.agentgpack` or `.claudepack` pack export/import.*
*- Watchers to refresh the sidebar when files change outside the extension.*

## Comandos

- `Agente G: Open Agent Graph`
- `Agente G: Refresh Agent Graph`
- `Agente G: New Agent`
- `Agente G: New Skill`
- `Agente G: Add MCP Server`
- `Agente G: Export Pack`
- `Agente G: Import Pack`

*Commands*

*- `Agente G: Open Agent Graph`*
*- `Agente G: Refresh Agent Graph`*
*- `Agente G: New Agent`*
*- `Agente G: New Skill`*
*- `Agente G: Add MCP Server`*
*- `Agente G: Export Pack`*
*- `Agente G: Import Pack`*

## Configuração

Use `agenteG.scanGlobs` para definir quais arquivos serão escaneados, `agenteG.maxFiles` para limitar o volume por workspace e `agenteG.defaultLocation` para escolher onde novos agents/skills serão criados.

*Use `agenteG.scanGlobs` to define which files are scanned, `agenteG.maxFiles` to limit the volume per workspace, and `agenteG.defaultLocation` to choose where new agents/skills are created.*

```json
{
  "agenteG.scanGlobs": [
    ".agents/**/*.md",
    "agents/**/*.md",
    "skills/**/SKILL.md",
    ".claude/**/skills/**/SKILL.md"
  ],
  "agenteG.maxFiles": 1000,
  "agenteG.defaultLocation": "auto"
}
```

## Metadados suportados

Agente G lê campos comuns de frontmatter para identificar nós, status e relações.

*Agente G reads common frontmatter fields to identify nodes, status, and relationships.*

```yaml
---
name: workflow-router
description: Routes workflow decisions.
group: 01-orchestration
role_type: orchestrator
status: active
tools:
  - codebase
  - search
handoffs:
  - quality-gate-controller
skills:
  - mempack-compress
---
```

Links Markdown para outros arquivos `.md` também aparecem como arestas `references` quando o destino é encontrado no escaneamento.

*Markdown links to other `.md` files also appear as `references` edges when the target is found during scanning.*

## MCP

Agente G lê `.vscode/mcp.json`, `.claude/mcp.json` e `mcp.json`. Novos servidores MCP são gravados em `.vscode/mcp.json` e o toggle altera apenas o campo `enabled`.

*Agente G reads `.vscode/mcp.json`, `.claude/mcp.json`, and `mcp.json`. New MCP servers are written to `.vscode/mcp.json`, and toggling only changes the `enabled` field.*

## Packs

O export gera um arquivo `.agentgpack` com agents, skills e configs MCP encontrados no workspace. O import suporta modo `merge` e `replace` com confirmação.

*Export creates an `.agentgpack` file with agents, skills, and MCP configs found in the workspace. Import supports `merge` and `replace` modes with confirmation.*

## Desenvolvimento

Instale as dependências, rode a validação completa e gere o pacote `.vsix`.

*Install dependencies, run the full validation, and generate the `.vsix` package.*

```bash
npm install
npm run check
npm run package
```

A extensão empacotada é gerada como `agente-g-0.2.0.vsix`.

*The packaged extension is emitted as `agente-g-0.2.0.vsix`.*

## Escopo

A release `0.2.0` adiciona gestão local parecida com Agent Studio, mas sem instalação automática de conteúdo remoto. Registries externas ficam documentadas como URLs configuráveis para evolução futura.

*Release `0.2.0` adds local management similar to Agent Studio, but without automatic installation of remote content. External registries remain documented as configurable URLs for future evolution.*
