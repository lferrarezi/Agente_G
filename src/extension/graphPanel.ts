import * as vscode from "vscode";
import type { AgentGGraph } from "../core/types";
import { renderGraphHtml } from "../webview/renderGraphHtml";

export class GraphPanel {
  private static current: GraphPanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private disposables: vscode.Disposable[] = [];

  private constructor(private readonly extensionUri: vscode.Uri, graph: AgentGGraph) {
    this.panel = vscode.window.createWebviewPanel(
      "agenteGGraph",
      "Agente G",
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(extensionUri, "media")
        ]
      }
    );

    this.panel.onDidDispose(() => this.dispose(), undefined, this.disposables);
    this.panel.webview.onDidReceiveMessage((message: { type?: string; path?: string }) => {
      if (message.type === "openFile" && message.path) {
        void vscode.window.showTextDocument(vscode.Uri.file(message.path), { preview: false });
      }
    }, undefined, this.disposables);

    this.update(graph);
  }

  static render(extensionUri: vscode.Uri, graph: AgentGGraph): GraphPanel {
    if (GraphPanel.current) {
      GraphPanel.current.panel.reveal(vscode.ViewColumn.Beside);
      GraphPanel.current.update(graph);
      return GraphPanel.current;
    }
    GraphPanel.current = new GraphPanel(extensionUri, graph);
    return GraphPanel.current;
  }

  update(graph: AgentGGraph): void {
    const cytoscapeUri = this.panel.webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, "media", "cytoscape.min.js")
    );
    this.panel.webview.html = renderGraphHtml(graph, cytoscapeUri.toString(), nonce());
  }

  dispose(): void {
    GraphPanel.current = undefined;
    while (this.disposables.length > 0) {
      this.disposables.pop()?.dispose();
    }
  }
}

function nonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let value = "";
  for (let index = 0; index < 32; index += 1) {
    value += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return value;
}
