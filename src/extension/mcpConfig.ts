import path from "node:path";
import * as vscode from "vscode";

export interface McpServer {
  name: string;
  command?: string;
  args?: string[];
  description?: string;
  enabled?: boolean;
  configPath: string;
}

interface McpConfigFile {
  mcpServers?: Record<string, {
    command?: string;
    args?: string[];
    description?: string;
    enabled?: boolean;
    [key: string]: unknown;
  }>;
}

const configPaths = [".vscode/mcp.json", ".claude/mcp.json", "mcp.json"];

export async function listMcpServers(): Promise<McpServer[]> {
  const folder = getFirstWorkspaceFolder();
  if (!folder) {
    return [];
  }

  const servers: McpServer[] = [];
  for (const relativePath of configPaths) {
    const uri = vscode.Uri.joinPath(folder.uri, relativePath);
    const config = await readMcpConfig(uri);
    for (const [name, server] of Object.entries(config.mcpServers ?? {})) {
      servers.push({
        name,
        command: server.command,
        args: Array.isArray(server.args) ? server.args : [],
        description: server.description,
        enabled: server.enabled !== false,
        configPath: uri.fsPath
      });
    }
  }
  return servers;
}

export async function addMcpServer(): Promise<void> {
  const folder = requireWorkspaceFolder();
  const name = await vscode.window.showInputBox({ prompt: "MCP server name", placeHolder: "github" });
  if (!name) {
    return;
  }
  const command = await vscode.window.showInputBox({ prompt: "Command", placeHolder: "npx" });
  if (!command) {
    return;
  }
  const argsInput = await vscode.window.showInputBox({ prompt: "Arguments separated by spaces", placeHolder: "-y @modelcontextprotocol/server-github" });
  const description = await vscode.window.showInputBox({ prompt: "Description", placeHolder: "Interact with GitHub repos, issues, and PRs" });
  const uri = vscode.Uri.joinPath(folder.uri, ".vscode", "mcp.json");
  const config = await readMcpConfig(uri);
  config.mcpServers ??= {};
  config.mcpServers[name] = {
    command,
    args: splitArgs(argsInput ?? ""),
    enabled: true,
    description
  };
  await writeMcpConfig(uri, config);
  await vscode.window.showTextDocument(uri, { preview: false });
}

export async function toggleMcpServer(server: McpServer): Promise<void> {
  const uri = vscode.Uri.file(server.configPath);
  const config = await readMcpConfig(uri);
  const current = config.mcpServers?.[server.name];
  if (!current) {
    vscode.window.showWarningMessage(`MCP server "${server.name}" was not found.`);
    return;
  }
  current.enabled = current.enabled === false;
  await writeMcpConfig(uri, config);
}

export async function readMcpConfig(uri: vscode.Uri): Promise<McpConfigFile> {
  try {
    const bytes = await vscode.workspace.fs.readFile(uri);
    const parsed = JSON.parse(Buffer.from(bytes).toString("utf8")) as McpConfigFile;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    if (error instanceof vscode.FileSystemError) {
      return {};
    }
    return {};
  }
}

async function writeMcpConfig(uri: vscode.Uri, config: McpConfigFile): Promise<void> {
  await vscode.workspace.fs.createDirectory(vscode.Uri.file(path.dirname(uri.fsPath)));
  await vscode.workspace.fs.writeFile(uri, Buffer.from(`${JSON.stringify(config, null, 2)}\n`, "utf8"));
}

function splitArgs(value: string): string[] {
  return value.split(" ").map((item) => item.trim()).filter(Boolean);
}

function getFirstWorkspaceFolder(): vscode.WorkspaceFolder | undefined {
  return vscode.workspace.workspaceFolders?.[0];
}

function requireWorkspaceFolder(): vscode.WorkspaceFolder {
  const folder = getFirstWorkspaceFolder();
  if (!folder) {
    throw new Error("Agente G requires an open workspace folder.");
  }
  return folder;
}
