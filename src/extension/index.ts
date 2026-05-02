import * as vscode from "vscode";
import type { AgentGGraph } from "../core/types";
import { createArtifact, deleteArtifact, duplicateArtifact, copyArtifactLocation, toggleArtifactStatus } from "./artifactStore";
import { AgentGDiagnostics } from "./diagnostics";
import { AgenteGExplorerProvider, unwrapArtifactNode, unwrapMcpNode } from "./explorerProvider";
import { GraphPanel } from "./graphPanel";
import { addMcpServer, listMcpServers, toggleMcpServer } from "./mcpConfig";
import { exportPack, importPack } from "./packManager";
import { scanWorkspace } from "./workspaceScanner";

export function activate(context: vscode.ExtensionContext): void {
  const diagnostics = new AgentGDiagnostics();
  const explorer = new AgenteGExplorerProvider();
  const tree = vscode.window.createTreeView("agenteG.explorer", { treeDataProvider: explorer, showCollapseAll: true });
  let currentGraph: AgentGGraph = { nodes: [], edges: [], warnings: [], scannedFileCount: 0 };

  async function refreshModel(showStatus = true): Promise<AgentGGraph> {
    currentGraph = await enrichWithMcpNodes(await scanWorkspace());
    diagnostics.update(currentGraph);
    await explorer.refresh(currentGraph);
    if (showStatus) {
      vscode.window.setStatusBarMessage(
        `Agente G: ${currentGraph.nodes.length} nodes, ${currentGraph.edges.length} edges, ${currentGraph.warnings.length} warnings`,
        5000
      );
    }
    return currentGraph;
  }

  async function renderGraph(): Promise<void> {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "Agente G is scanning markdown artifacts",
        cancellable: false
      },
      async () => {
        const graph = await refreshModel(false);
        GraphPanel.render(context.extensionUri, graph);
        vscode.window.setStatusBarMessage(
          `Agente G: ${graph.nodes.length} nodes, ${graph.edges.length} edges, ${graph.warnings.length} warnings`,
          5000
        );
      }
    );
  }

  async function runAndRefresh(action: () => Promise<void>): Promise<void> {
    try {
      await action();
      await refreshModel();
    } catch (error) {
      vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
    }
  }

  const watchers = createWatchers(() => void refreshModel(false));
  void refreshModel(false);

  context.subscriptions.push(
    diagnostics,
    tree,
    ...watchers,
    vscode.commands.registerCommand("agenteG.openGraph", renderGraph),
    vscode.commands.registerCommand("agenteG.refreshGraph", async () => { await refreshModel(); }),
    vscode.commands.registerCommand("agenteG.newAgent", () => runAndRefresh(() => createArtifact("agent"))),
    vscode.commands.registerCommand("agenteG.newSkill", () => runAndRefresh(() => createArtifact("skill"))),
    vscode.commands.registerCommand("agenteG.duplicateItem", (item) => runAndRefresh(() => duplicateArtifact(requireArtifactNode(item)))),
    vscode.commands.registerCommand("agenteG.copyItemLocation", (item) => runAndRefresh(() => copyArtifactLocation(requireArtifactNode(item)))),
    vscode.commands.registerCommand("agenteG.toggleItemStatus", (item) => runAndRefresh(() => toggleArtifactStatus(requireArtifactNode(item)))),
    vscode.commands.registerCommand("agenteG.deleteItem", (item) => runAndRefresh(() => deleteArtifact(requireArtifactNode(item)))),
    vscode.commands.registerCommand("agenteG.addMcpServer", () => runAndRefresh(addMcpServer)),
    vscode.commands.registerCommand("agenteG.toggleMcpServer", (item) => runAndRefresh(() => toggleMcpServer(requireMcpNode(item)))),
    vscode.commands.registerCommand("agenteG.exportPack", exportPack),
    vscode.commands.registerCommand("agenteG.importPack", () => runAndRefresh(importPack))
  );

  void currentGraph;
}

export function deactivate(): void {
  // VSCode disposes registered subscriptions from the extension context.
}

async function enrichWithMcpNodes(graph: AgentGGraph): Promise<AgentGGraph> {
  const servers = await listMcpServers();
  return {
    ...graph,
    nodes: [
      ...graph.nodes,
      ...servers.map((server) => ({
        id: `tool:mcp-${server.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: `mcp:${server.name}`,
        kind: "tool" as const,
        description: server.description,
        metadata: {
          status: server.enabled === false ? "inactive" : "active",
          command: server.command,
          source: "mcp"
        },
        source: {
          workspacePath: server.configPath.slice(0, server.configPath.length - server.configPath.split("/").pop()!.length - 1),
          relativePath: server.configPath.split("/").pop() ?? "mcp.json"
        }
      }))
    ]
  };
}

function createWatchers(onChange: () => void): vscode.FileSystemWatcher[] {
  const patterns = ["**/*.agent.md", "**/SKILL.md", "**/mcp.json"];
  return patterns.map((pattern) => {
    const watcher = vscode.workspace.createFileSystemWatcher(pattern);
    watcher.onDidCreate(onChange);
    watcher.onDidChange(onChange);
    watcher.onDidDelete(onChange);
    return watcher;
  });
}

function requireArtifactNode(item: unknown) {
  const node = unwrapArtifactNode(item);
  if (!node) {
    throw new Error("Select an agent or skill item first.");
  }
  return node;
}

function requireMcpNode(item: unknown) {
  const node = unwrapMcpNode(item);
  if (!node) {
    throw new Error("Select an MCP server item first.");
  }
  return node;
}
