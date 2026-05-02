import matter from "gray-matter";
import path from "node:path";
import * as vscode from "vscode";
import { slugify } from "../core/markdownParser";
import type { AgentGNode } from "../core/types";

export type ManagedKind = "agent" | "skill";

export interface ManagedArtifact {
  kind: ManagedKind;
  name: string;
  uri: vscode.Uri;
}

export async function createArtifact(kind: ManagedKind): Promise<void> {
  const folder = requireWorkspaceFolder();
  const name = await vscode.window.showInputBox({
    prompt: kind === "agent" ? "Agent name" : "Skill name",
    placeHolder: kind === "agent" ? "workflow-router" : "article-writing",
    validateInput: (value) => value.trim() ? undefined : "Name is required"
  });
  if (!name) {
    return;
  }

  const base = await resolveCreationBase(folder);
  const uri = targetUriFor(kind, folder, base, slugify(name));
  await ensureDoesNotExist(uri);
  await vscode.workspace.fs.createDirectory(parentUri(uri));
  await vscode.workspace.fs.writeFile(uri, Buffer.from(templateFor(kind, name), "utf8"));
  await vscode.window.showTextDocument(uri, { preview: false });
}

export async function duplicateArtifact(node: AgentGNode): Promise<void> {
  const artifact = nodeToArtifact(node);
  if (!artifact) {
    return;
  }
  const content = await readText(artifact.uri);
  const parsed = matter(content);
  const newName = `${artifact.name}-copy`;
  parsed.data.name = newName;
  const newUri = vscode.Uri.joinPath(parentUri(artifact.uri), `${slugify(newName)}${fileSuffix(artifact)}`);
  await ensureDoesNotExist(newUri);
  await vscode.workspace.fs.writeFile(newUri, Buffer.from(matter.stringify(parsed.content, parsed.data), "utf8"));
  await vscode.window.showTextDocument(newUri, { preview: false });
}

export async function copyArtifactLocation(node: AgentGNode): Promise<void> {
  const artifact = nodeToArtifact(node);
  const folder = vscode.workspace.getWorkspaceFolder(artifact?.uri ?? vscode.Uri.file(""));
  if (!artifact || !folder) {
    return;
  }
  const source = artifact.uri.fsPath.includes(`${path.sep}.claude${path.sep}`) ? ".claude" : ".agents";
  const target = source === ".claude" ? ".agents" : ".claude";
  const targetUri = targetUriFor(artifact.kind, folder, target, slugify(artifact.name));
  await ensureDoesNotExist(targetUri);
  await vscode.workspace.fs.createDirectory(parentUri(targetUri));
  await vscode.workspace.fs.copy(artifact.uri, targetUri);
  await vscode.window.showTextDocument(targetUri, { preview: false });
}

export async function toggleArtifactStatus(node: AgentGNode): Promise<void> {
  const artifact = nodeToArtifact(node);
  if (!artifact) {
    return;
  }
  const content = await readText(artifact.uri);
  const parsed = matter(content);
  parsed.data.status = parsed.data.status === "inactive" ? "active" : "inactive";
  await vscode.workspace.fs.writeFile(artifact.uri, Buffer.from(matter.stringify(parsed.content, parsed.data), "utf8"));
}

export async function deleteArtifact(node: AgentGNode): Promise<void> {
  const artifact = nodeToArtifact(node);
  if (!artifact) {
    return;
  }
  const answer = await vscode.window.showWarningMessage(
    `Delete ${artifact.kind} "${artifact.name}"? This moves the file to trash when supported.`,
    { modal: true },
    "Delete"
  );
  if (answer !== "Delete") {
    return;
  }
  await vscode.workspace.fs.delete(artifact.uri, { recursive: artifact.kind === "skill", useTrash: true });
}

export function nodeToArtifact(node: AgentGNode | undefined): ManagedArtifact | undefined {
  if (!node?.source || (node.kind !== "agent" && node.kind !== "skill")) {
    return undefined;
  }
  return {
    kind: node.kind,
    name: node.name,
    uri: vscode.Uri.file(`${node.source.workspacePath}/${node.source.relativePath}`)
  };
}

async function resolveCreationBase(folder: vscode.WorkspaceFolder): Promise<".agents" | ".claude"> {
  const configured = vscode.workspace.getConfiguration("agenteG").get<string>("defaultLocation", "auto");
  if (configured === ".agents" || configured === ".claude") {
    return configured;
  }
  if (await exists(vscode.Uri.joinPath(folder.uri, ".agents"))) {
    return ".agents";
  }
  if (await exists(vscode.Uri.joinPath(folder.uri, ".claude"))) {
    return ".claude";
  }
  return ".agents";
}

function targetUriFor(kind: ManagedKind, folder: vscode.WorkspaceFolder, base: ".agents" | ".claude", slug: string): vscode.Uri {
  if (base === ".claude") {
    return kind === "agent"
      ? vscode.Uri.joinPath(folder.uri, ".claude", "agents", `${slug}.md`)
      : vscode.Uri.joinPath(folder.uri, ".claude", "skills", slug, "SKILL.md");
  }
  return kind === "agent"
    ? vscode.Uri.joinPath(folder.uri, ".agents", `${slug}.agent.md`)
    : vscode.Uri.joinPath(folder.uri, ".agents", "skills", slug, "SKILL.md");
}

function templateFor(kind: ManagedKind, name: string): string {
  if (kind === "skill") {
    return `---\nname: ${name}\ndescription: Describe what this skill helps with.\nstatus: active\n---\n\n# ${name}\n\n## Skill Instructions\n\nDescribe the skill behavior here.\n`;
  }
  return `---\nname: ${name}\ndescription: Describe when this agent should be used.\nrole_type: specialist\nstatus: active\ntools: []\nhandoffs: []\n---\n\n# ${name}\n\n## Mission\n\nDescribe this agent's mission here.\n\n## Instructions\n\nDescribe how this agent should operate.\n`;
}

function fileSuffix(artifact: ManagedArtifact): string {
  return artifact.kind === "agent" && artifact.uri.fsPath.endsWith(".agent.md") ? ".agent.md" : ".md";
}

async function ensureDoesNotExist(uri: vscode.Uri): Promise<void> {
  if (await exists(uri)) {
    throw new Error(`File already exists: ${uri.fsPath}`);
  }
}

async function exists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

async function readText(uri: vscode.Uri): Promise<string> {
  return Buffer.from(await vscode.workspace.fs.readFile(uri)).toString("utf8");
}

function parentUri(uri: vscode.Uri): vscode.Uri {
  return vscode.Uri.file(path.dirname(uri.fsPath));
}

function requireWorkspaceFolder(): vscode.WorkspaceFolder {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    throw new Error("Agente G requires an open workspace folder.");
  }
  return folder;
}
