# Agente G

Agente G é uma extensão read-only para VSCode, VSCodium e Antigravity que visualiza agentes, skills e tools definidos em Markdown como um grafo interativo.

*Agente G is a read-only extension for VSCode, VSCodium, and Antigravity that visualizes Markdown-defined agents, skills, and tools as an interactive graph.*

Autor: Luiz A A Ferrarezi.

*Author: Luiz A A Ferrarezi.*

Ela mantém os arquivos `.md` como fonte da verdade. O objetivo é melhorar navegação, rastreabilidade e entendimento dos fluxos sem substituir o editor padrão.

*It keeps `.md` files as the source of truth. Its goal is to improve navigation, traceability, and flow understanding without replacing the standard editor.*

## Funcionalidades

- Escaneia artefatos Markdown a partir de globs configuráveis do workspace.
- Lê frontmatter YAML em `.agent.md`, `SKILL.md` e documentos Markdown relacionados.
- Monta um grafo com agentes, skills, tools, gates, documentos e relacionamentos.
- Abre o arquivo Markdown original quando você clica em um nó do grafo.
- Reporta nós duplicados, destinos ausentes e nós órfãos por diagnostics do VSCode.
- Opera de forma totalmente read-only na primeira release.

*Features*

*- Scans Markdown artifacts from configurable workspace globs.*
*- Reads YAML frontmatter from `.agent.md`, `SKILL.md`, and related Markdown documents.*
*- Builds a graph with agents, skills, tools, gates, documents, and relationships.*
*- Opens the original Markdown file when you click a graph node.*
*- Reports duplicate nodes, missing targets, and orphan nodes through VSCode diagnostics.*
*- Runs entirely read-only in the first release.*

## Comandos e acesso rápido

- `Agente G: Open Agent Graph`
- `Agente G: Refresh Agent Graph`
- Em arquivos Markdown, use também o botão do Agente G no topo do editor.

*Commands and quick access*

*- `Agente G: Open Agent Graph`*
*- `Agente G: Refresh Agent Graph`*
*- In Markdown files, you can also use the Agente G button in the editor title bar.*

## Configuração

Use `agenteG.scanGlobs` para definir quais arquivos serão escaneados e `agenteG.maxFiles` para limitar o volume por workspace.

*Use `agenteG.scanGlobs` to define which files are scanned and `agenteG.maxFiles` to limit the volume per workspace.*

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

## Metadados suportados

Agente G lê campos comuns de frontmatter para identificar nós e relações.

*Agente G reads common frontmatter fields to identify nodes and relationships.*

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

Links Markdown para outros arquivos `.md` também aparecem como arestas `references` quando o destino é encontrado no escaneamento.

*Markdown links to other `.md` files also appear as `references` edges when the target is found during scanning.*

## Desenvolvimento

Instale as dependências, rode a validação completa e gere o pacote `.vsix`.

*Install dependencies, run the full validation, and generate the `.vsix` package.*

```bash
npm install
npm run check
npm run package
```

A extensão empacotada é gerada como `agente-g-0.1.3.vsix`.

*The packaged extension is emitted as `agente-g-0.1.3.vsix`.*

## Escopo

A release `0.1.3` mantém o MVP intencionalmente read-only. Templates de criação, edição visual e geração assistida por IA ficam fora do MVP inicial.

*Release `0.1.3` keeps the MVP intentionally read-only. Creation templates, visual editing, and AI-assisted generation are outside the initial MVP.*
