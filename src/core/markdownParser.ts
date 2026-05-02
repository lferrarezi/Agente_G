import matter from "gray-matter";
import path from "node:path";
import type { AgentGNode, NodeKind, ParsedMarkdownArtifact, SourceLocation } from "./types";

const markdownLinkPattern = /\[[^\]]+\]\(([^)]+\.md(?:#[^)]+)?)\)/gi;

export interface MarkdownFileInput {
  workspacePath: string;
  relativePath: string;
  content: string;
}

export function parseMarkdownArtifact(input: MarkdownFileInput): ParsedMarkdownArtifact {
  const parsed = matter(input.content);
  const data = normalizeRecord(parsed.data);
  const source: SourceLocation = {
    workspacePath: input.workspacePath,
    relativePath: normalizePath(input.relativePath)
  };
  const kind = inferNodeKind(input.relativePath, data);
  const name = normalizeName(data.name, input.relativePath);
  const id = makeNodeId(kind, name);
  const node: AgentGNode = {
    id,
    name,
    kind,
    description: asOptionalString(data.description),
    group: asOptionalString(data.group),
    roleType: asOptionalString(data.role_type ?? data.roleType),
    source,
    metadata: data
  };

  return {
    node,
    handoffs: normalizeStringArray(data.handoffs),
    tools: normalizeStringArray(data.tools),
    skills: normalizeStringArray(data.skills),
    references: extractMarkdownReferences(parsed.content)
  };
}

export function makeNodeId(kind: NodeKind, name: string): string {
  return `${kind}:${slugify(name)}`;
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function inferNodeKind(relativePath: string, data: Record<string, unknown>): NodeKind {
  const explicit = asOptionalString(data.kind ?? data.type);
  if (explicit === "agent" || explicit === "skill" || explicit === "tool" || explicit === "gate" || explicit === "doc") {
    return explicit;
  }

  const normalizedPath = normalizePath(relativePath).toLowerCase();
  if (normalizedPath.endsWith(".agent.md")) {
    return "agent";
  }
  if (normalizedPath.endsWith("/skill.md") || normalizedPath === "skill.md") {
    return "skill";
  }
  if (normalizedPath.includes("tool")) {
    return "tool";
  }
  if (normalizedPath.includes("gate") || normalizedPath.includes("hitl")) {
    return "gate";
  }
  return "doc";
}

function normalizeName(value: unknown, relativePath: string): string {
  const explicit = asOptionalString(value);
  if (explicit) {
    return explicit;
  }

  const base = path.basename(relativePath).replace(/\.agent\.md$/i, "").replace(/\.md$/i, "");
  if (base.toLowerCase() === "skill") {
    return path.basename(path.dirname(relativePath));
  }
  return base;
}

function normalizeStringArray(value: unknown): string[] {
  if (!value) {
    return [];
  }
  if (Array.isArray(value)) {
    return value.map((item) => asOptionalString(item)).filter((item): item is string => Boolean(item));
  }
  const single = asOptionalString(value);
  return single ? [single] : [];
}

function extractMarkdownReferences(content: string): string[] {
  const references = new Set<string>();
  for (const match of content.matchAll(markdownLinkPattern)) {
    const target = match[1]?.split("#")[0];
    if (target && !target.startsWith("http")) {
      references.add(normalizePath(target));
    }
  }
  return [...references];
}

function asOptionalString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizePath(value: string): string {
  return value.replaceAll(path.sep, "/");
}
