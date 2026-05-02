import type { AgentGGraph } from "../core/types";

export function renderGraphHtml(graph: AgentGGraph, cytoscapeUri: string, nonce: string): string {
  const graphJson = JSON.stringify(toCytoscapeElements(graph)).replaceAll("</", "<\\/");
  const summary = `${graph.nodes.length} nodes, ${graph.edges.length} edges, ${graph.warnings.length} warnings`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <title>Agente G</title>
  <script nonce="${nonce}" src="${cytoscapeUri}"></script>
  <style>
    :root {
      color-scheme: light dark;
      --bg: var(--vscode-editor-background);
      --fg: var(--vscode-editor-foreground);
      --muted: var(--vscode-descriptionForeground);
      --border: var(--vscode-panel-border);
      --accent: var(--vscode-button-background);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      height: 100vh;
      display: grid;
      grid-template-rows: auto 1fr;
      background: var(--bg);
      color: var(--fg);
      font-family: var(--vscode-font-family);
      font-size: var(--vscode-font-size);
    }
    header {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 12px;
      align-items: center;
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
    }
    .title {
      display: flex;
      align-items: baseline;
      gap: 10px;
      min-width: 0;
    }
    h1 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      white-space: nowrap;
    }
    .summary {
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .controls {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    input, select, button {
      height: 28px;
      border: 1px solid var(--border);
      background: var(--vscode-input-background);
      color: var(--fg);
      border-radius: 4px;
      padding: 0 8px;
      font: inherit;
    }
    button {
      background: var(--accent);
      color: var(--vscode-button-foreground);
      cursor: pointer;
    }
    #graph {
      width: 100%;
      height: 100%;
    }
  </style>
</head>
<body>
  <header>
    <div class="title">
      <h1>Agente G</h1>
      <span class="summary">${escapeHtml(summary)}</span>
    </div>
    <div class="controls">
      <input id="search" type="search" placeholder="Filter nodes" aria-label="Filter nodes">
      <select id="kind" aria-label="Filter by kind">
        <option value="">All</option>
        <option value="agent">Agents</option>
        <option value="skill">Skills</option>
        <option value="tool">Tools</option>
        <option value="gate">Gates</option>
        <option value="doc">Docs</option>
      </select>
      <button id="fit" type="button">Fit</button>
    </div>
  </header>
  <main id="graph"></main>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const elements = ${graphJson};
    const cy = cytoscape({
      container: document.getElementById("graph"),
      elements,
      wheelSensitivity: 0.2,
      layout: { name: "cose", animate: false, fit: true, padding: 36 },
      style: [
        {
          selector: "node",
          style: {
            "background-color": "data(color)",
            "border-color": "data(borderColor)",
            "border-width": 1,
            "label": "data(label)",
            "color": "var(--fg)",
            "font-size": 10,
            "text-valign": "bottom",
            "text-halign": "center",
            "text-margin-y": 4,
            "width": "data(size)",
            "height": "data(size)"
          }
        },
        {
          selector: "node[unresolved]",
          style: {
            "border-style": "dashed",
            "border-width": 2,
            "opacity": 0.65
          }
        },
        {
          selector: "edge",
          style: {
            "curve-style": "bezier",
            "target-arrow-shape": "triangle",
            "line-color": "data(color)",
            "target-arrow-color": "data(color)",
            "width": 1.4,
            "label": "data(label)",
            "font-size": 8,
            "text-rotation": "autorotate",
            "color": "var(--muted)"
          }
        },
        {
          selector: ".hidden",
          style: { "display": "none" }
        },
        {
          selector: ":selected",
          style: {
            "border-width": 4,
            "border-color": "var(--vscode-focusBorder)"
          }
        }
      ]
    });

    cy.on("tap", "node", (event) => {
      const source = event.target.data("source");
      if (source) {
        vscode.postMessage({ type: "openFile", path: source });
      }
    });

    const search = document.getElementById("search");
    const kind = document.getElementById("kind");
    document.getElementById("fit").addEventListener("click", () => cy.fit(undefined, 36));
    search.addEventListener("input", applyFilters);
    kind.addEventListener("change", applyFilters);

    function applyFilters() {
      const query = search.value.trim().toLowerCase();
      const selectedKind = kind.value;
      cy.elements().removeClass("hidden");
      cy.nodes().forEach((node) => {
        const matchesQuery = !query || node.data("label").toLowerCase().includes(query);
        const matchesKind = !selectedKind || node.data("kind") === selectedKind;
        if (!matchesQuery || !matchesKind) {
          node.addClass("hidden");
        }
      });
      cy.edges().forEach((edge) => {
        if (edge.source().hasClass("hidden") || edge.target().hasClass("hidden")) {
          edge.addClass("hidden");
        }
      });
    }
  </script>
</body>
</html>`;
}

function toCytoscapeElements(graph: AgentGGraph): Array<{ data: Record<string, unknown> }> {
  return [
    ...graph.nodes.map((node) => ({
      data: {
        id: node.id,
        label: node.name,
        kind: node.kind,
        source: node.source ? `${node.source.workspacePath}/${node.source.relativePath}` : undefined,
        unresolved: !node.source,
        color: colorForKind(node.kind),
        borderColor: node.source ? "#6b7280" : "#f59e0b",
        size: node.kind === "agent" ? 34 : 26
      }
    })),
    ...graph.edges.map((edge) => ({
      data: {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        color: edge.unresolved ? "#f59e0b" : colorForEdge(edge.kind)
      }
    }))
  ];
}

function colorForKind(kind: string): string {
  const colors: Record<string, string> = {
    agent: "#3b82f6",
    skill: "#10b981",
    tool: "#f97316",
    gate: "#ef4444",
    doc: "#8b5cf6"
  };
  return colors[kind] ?? "#6b7280";
}

function colorForEdge(kind: string): string {
  const colors: Record<string, string> = {
    handoff: "#60a5fa",
    "uses-tool": "#fb923c",
    "declares-skill": "#34d399",
    references: "#a78bfa"
  };
  return colors[kind] ?? "#9ca3af";
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const escaped: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return escaped[char] ?? char;
  });
}
