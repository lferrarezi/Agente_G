import * as vscode from "vscode";
import { scanWorkspace } from "./workspaceScanner";
import { listMcpServers, readMcpConfig } from "./mcpConfig";

interface AgentGPack {
  version: string;
  exportedAt: string;
  projectName: string;
  agents: PackFile[];
  skills: PackFile[];
  mcpConfigs: PackFile[];
}

interface PackFile {
  relativePath: string;
  content: string;
}

export async function exportPack(): Promise<void> {
  const folder = requireWorkspaceFolder();
  const graph = await scanWorkspace();
  const agents = await packNodes(graph.nodes.filter((node) => node.kind === "agent"));
  const skills = await packNodes(graph.nodes.filter((node) => node.kind === "skill"));
  const mcpConfigs = await packMcpConfigs();
  const pack: AgentGPack = {
    version: "1.0",
    exportedAt: new Date().toISOString(),
    projectName: folder.name,
    agents,
    skills,
    mcpConfigs
  };
  const target = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.joinPath(folder.uri, `${folder.name}.agentgpack`),
    filters: { "Agente G Pack": ["agentgpack", "claudepack"], "JSON": ["json"] }
  });
  if (!target) {
    return;
  }
  await vscode.workspace.fs.writeFile(target, Buffer.from(`${JSON.stringify(pack, null, 2)}\n`, "utf8"));
}

export async function importPack(): Promise<void> {
  const folder = requireWorkspaceFolder();
  const selected = await vscode.window.showOpenDialog({
    canSelectFiles: true,
    canSelectFolders: false,
    canSelectMany: false,
    filters: { "Agente G Pack": ["agentgpack", "claudepack", "json"] }
  });
  const uri = selected?.[0];
  if (!uri) {
    return;
  }
  const mode = await vscode.window.showQuickPick(["merge", "replace"], {
    placeHolder: "Import mode. Replace deletes only files that are present in the pack paths before writing them."
  });
  if (!mode) {
    return;
  }
  const parsed = JSON.parse(Buffer.from(await vscode.workspace.fs.readFile(uri)).toString("utf8")) as Partial<AgentGPack>;
  const files = [...(parsed.agents ?? []), ...(parsed.skills ?? []), ...(parsed.mcpConfigs ?? [])].filter(isPackFile);
  if (mode === "replace") {
    const answer = await vscode.window.showWarningMessage(
      `Replace ${files.length} files from pack "${uri.fsPath}"?`,
      { modal: true },
      "Replace"
    );
    if (answer !== "Replace") {
      return;
    }
  }
  for (const file of files) {
    const target = vscode.Uri.joinPath(folder.uri, file.relativePath);
    if (mode === "merge" && await exists(target)) {
      continue;
    }
    await vscode.workspace.fs.createDirectory(parentUri(target));
    await vscode.workspace.fs.writeFile(target, Buffer.from(file.content, "utf8"));
  }
}

async function packNodes(nodes: Array<{ source?: { workspacePath: string; relativePath: string } }>): Promise<PackFile[]> {
  const files: PackFile[] = [];
  for (const node of nodes) {
    if (!node.source) {
      continue;
    }
    const uri = vscode.Uri.file(`${node.source.workspacePath}/${node.source.relativePath}`);
    files.push({
      relativePath: node.source.relativePath,
      content: Buffer.from(await vscode.workspace.fs.readFile(uri)).toString("utf8")
    });
  }
  return files;
}

async function packMcpConfigs(): Promise<PackFile[]> {
  const folder = requireWorkspaceFolder();
  const paths = [".vscode/mcp.json", ".claude/mcp.json", "mcp.json"];
  const files: PackFile[] = [];
  await listMcpServers();
  for (const relativePath of paths) {
    const uri = vscode.Uri.joinPath(folder.uri, relativePath);
    const config = await readMcpConfig(uri);
    if (Object.keys(config.mcpServers ?? {}).length === 0) {
      continue;
    }
    files.push({
      relativePath,
      content: `${JSON.stringify(config, null, 2)}\n`
    });
  }
  return files;
}

function isPackFile(value: unknown): value is PackFile {
  return Boolean(
    value &&
    typeof value === "object" &&
    typeof (value as PackFile).relativePath === "string" &&
    typeof (value as PackFile).content === "string"
  );
}

async function exists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

function parentUri(uri: vscode.Uri): vscode.Uri {
  const index = uri.path.lastIndexOf("/");
  return uri.with({ path: uri.path.slice(0, index) });
}

function requireWorkspaceFolder(): vscode.WorkspaceFolder {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    throw new Error("Agente G requires an open workspace folder.");
  }
  return folder;
}
