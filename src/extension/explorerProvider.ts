import * as vscode from "vscode";
import type { AgentGGraph, AgentGNode, GraphWarning, NodeKind } from "../core/types";
import { listMcpServers, type McpServer } from "./mcpConfig";

type ExplorerNode = SectionNode | ArtifactNode | McpNode | WarningNode | EmptyNode;

interface SectionNode {
  type: "section";
  label: string;
  section: "agents" | "skills" | "tools" | "mcps" | "warnings";
}

interface ArtifactNode {
  type: "artifact";
  node: AgentGNode;
}

interface McpNode {
  type: "mcp";
  server: McpServer;
}

interface WarningNode {
  type: "warning";
  warning: GraphWarning;
}

interface EmptyNode {
  type: "empty";
  label: string;
}

export class AgenteGExplorerProvider implements vscode.TreeDataProvider<ExplorerNode> {
  private readonly emitter = new vscode.EventEmitter<ExplorerNode | undefined | null | void>();
  readonly onDidChangeTreeData = this.emitter.event;
  private graph: AgentGGraph = { nodes: [], edges: [], warnings: [], scannedFileCount: 0 };
  private mcpServers: McpServer[] = [];

  async refresh(graph: AgentGGraph): Promise<void> {
    this.graph = graph;
    this.mcpServers = await listMcpServers();
    this.emitter.fire();
  }

  getTreeItem(element: ExplorerNode): vscode.TreeItem {
    if (element.type === "section") {
      const item = new vscode.TreeItem(element.label, vscode.TreeItemCollapsibleState.Expanded);
      item.contextValue = `agenteG.section.${element.section}`;
      item.iconPath = sectionIcon(element.section);
      return item;
    }

    if (element.type === "artifact") {
      const status = String(element.node.metadata.status ?? "active");
      const item = new vscode.TreeItem(element.node.name, vscode.TreeItemCollapsibleState.None);
      item.description = [element.node.group, status === "inactive" ? "inactive" : undefined].filter(Boolean).join(" | ");
      item.tooltip = element.node.source?.relativePath ?? element.node.description;
      item.contextValue = `agenteG.${element.node.kind}.${status}`;
      item.iconPath = artifactIcon(element.node.kind, status);
      if (element.node.source) {
        item.command = {
          command: "vscode.open",
          title: "Open",
          arguments: [vscode.Uri.file(`${element.node.source.workspacePath}/${element.node.source.relativePath}`)]
        };
      }
      return item;
    }

    if (element.type === "mcp") {
      const item = new vscode.TreeItem(element.server.name, vscode.TreeItemCollapsibleState.None);
      item.description = element.server.enabled === false ? "inactive" : element.server.command;
      item.tooltip = element.server.description ?? element.server.configPath;
      item.contextValue = "agenteG.mcp";
      item.iconPath = new vscode.ThemeIcon(element.server.enabled === false ? "circle-outline" : "server-process");
      item.command = {
        command: "vscode.open",
        title: "Open MCP config",
        arguments: [vscode.Uri.file(element.server.configPath)]
      };
      return item;
    }

    if (element.type === "warning") {
      const item = new vscode.TreeItem(element.warning.message, vscode.TreeItemCollapsibleState.None);
      item.contextValue = "agenteG.warning";
      item.iconPath = new vscode.ThemeIcon(element.warning.code === "missing-target" ? "warning" : "info");
      if (element.warning.source) {
        item.command = {
          command: "vscode.open",
          title: "Open warning source",
          arguments: [vscode.Uri.file(`${element.warning.source.workspacePath}/${element.warning.source.relativePath}`)]
        };
      }
      return item;
    }

    const item = new vscode.TreeItem(element.label, vscode.TreeItemCollapsibleState.None);
    item.contextValue = "agenteG.empty";
    item.iconPath = new vscode.ThemeIcon("circle-slash");
    return item;
  }

  getChildren(element?: ExplorerNode): ExplorerNode[] {
    if (!element) {
      return [
        { type: "section", label: `Agents (${this.count("agent")})`, section: "agents" },
        { type: "section", label: `Skills (${this.count("skill")})`, section: "skills" },
        { type: "section", label: `Tools (${this.count("tool")})`, section: "tools" },
        { type: "section", label: `MCPs (${this.mcpServers.length})`, section: "mcps" },
        { type: "section", label: `Warnings (${this.graph.warnings.length})`, section: "warnings" }
      ];
    }
    if (element.type !== "section") {
      return [];
    }
    if (element.section === "mcps") {
      return this.mcpServers.length ? this.mcpServers.map((server) => ({ type: "mcp", server })) : [{ type: "empty", label: "No MCP servers found" }];
    }
    if (element.section === "warnings") {
      return this.graph.warnings.length ? this.graph.warnings.slice(0, 100).map((warning) => ({ type: "warning", warning })) : [{ type: "empty", label: "No warnings" }];
    }
    const kindBySection: Record<SectionNode["section"], NodeKind | undefined> = {
      agents: "agent",
      skills: "skill",
      tools: "tool",
      mcps: undefined,
      warnings: undefined
    };
    const kind = kindBySection[element.section];
    const nodes = this.graph.nodes.filter((node) => node.kind === kind && node.source).sort((a, b) => a.name.localeCompare(b.name));
    return nodes.length ? nodes.map((node) => ({ type: "artifact", node })) : [{ type: "empty", label: `No ${element.section} found` }];
  }

  private count(kind: NodeKind): number {
    return this.graph.nodes.filter((node) => node.kind === kind && node.source).length;
  }
}

export function unwrapArtifactNode(value: unknown): AgentGNode | undefined {
  if (value && typeof value === "object" && (value as ArtifactNode).type === "artifact") {
    return (value as ArtifactNode).node;
  }
  return undefined;
}

export function unwrapMcpNode(value: unknown): McpServer | undefined {
  if (value && typeof value === "object" && (value as McpNode).type === "mcp") {
    return (value as McpNode).server;
  }
  return undefined;
}

function sectionIcon(section: SectionNode["section"]): vscode.ThemeIcon {
  const icons: Record<SectionNode["section"], string> = {
    agents: "hubot",
    skills: "sparkle",
    tools: "tools",
    mcps: "server-process",
    warnings: "warning"
  };
  return new vscode.ThemeIcon(icons[section]);
}

function artifactIcon(kind: NodeKind, status: string): vscode.ThemeIcon {
  if (status === "inactive") {
    return new vscode.ThemeIcon("circle-outline");
  }
  const icons: Partial<Record<NodeKind, string>> = {
    agent: "hubot",
    skill: "sparkle",
    tool: "tools",
    gate: "shield",
    doc: "markdown"
  };
  return new vscode.ThemeIcon(icons[kind] ?? "file");
}
