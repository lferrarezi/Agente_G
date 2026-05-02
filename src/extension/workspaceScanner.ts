import * as vscode from "vscode";
import { buildGraph } from "../core/graphBuilder";
import type { AgentGGraph } from "../core/types";

const defaultGlobs = [".agents/**/*.md", "agents/**/*.md", "skills/**/SKILL.md", ".claude/**/skills/**/SKILL.md"];

export async function scanWorkspace(): Promise<AgentGGraph> {
  const folders = vscode.workspace.workspaceFolders ?? [];
  if (folders.length === 0) {
    return { nodes: [], edges: [], warnings: [], scannedFileCount: 0 };
  }

  const config = vscode.workspace.getConfiguration("agenteG");
  const scanGlobs = config.get<string[]>("scanGlobs", defaultGlobs);
  const maxFiles = config.get<number>("maxFiles", 1000);
  const files = [];

  for (const folder of folders) {
    const uris = await findMarkdownUris(scanGlobs, maxFiles - files.length, folder);
    for (const uri of uris) {
      const content = await vscode.workspace.fs.readFile(uri);
      files.push({
        workspacePath: folder.uri.fsPath,
        relativePath: vscode.workspace.asRelativePath(uri, false),
        content: Buffer.from(content).toString("utf8")
      });
      if (files.length >= maxFiles) {
        break;
      }
    }
  }

  return buildGraph(files);
}

async function findMarkdownUris(scanGlobs: string[], remaining: number, folder: vscode.WorkspaceFolder): Promise<vscode.Uri[]> {
  const found = new Map<string, vscode.Uri>();
  for (const glob of scanGlobs) {
    if (found.size >= remaining) {
      break;
    }
    const pattern = new vscode.RelativePattern(folder, glob);
    const uris = await vscode.workspace.findFiles(pattern, "**/{node_modules,out,.git}/**", remaining - found.size);
    for (const uri of uris) {
      found.set(uri.toString(), uri);
    }
  }
  return [...found.values()];
}
