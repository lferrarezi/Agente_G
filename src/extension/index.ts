import * as vscode from "vscode";
import { AgentGDiagnostics } from "./diagnostics";
import { GraphPanel } from "./graphPanel";
import { scanWorkspace } from "./workspaceScanner";

export function activate(context: vscode.ExtensionContext): void {
  const diagnostics = new AgentGDiagnostics();

  async function renderGraph(): Promise<void> {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "Agente G is scanning markdown artifacts",
        cancellable: false
      },
      async () => {
        const graph = await scanWorkspace();
        diagnostics.update(graph);
        GraphPanel.render(context.extensionUri, graph);
        vscode.window.setStatusBarMessage(
          `Agente G: ${graph.nodes.length} nodes, ${graph.edges.length} edges, ${graph.warnings.length} warnings`,
          5000
        );
      }
    );
  }

  context.subscriptions.push(
    diagnostics,
    vscode.commands.registerCommand("agenteG.openGraph", renderGraph),
    vscode.commands.registerCommand("agenteG.refreshGraph", renderGraph)
  );
}

export function deactivate(): void {
  // VSCode disposes registered subscriptions from the extension context.
}
