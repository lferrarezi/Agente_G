import path from "node:path";
import { makeNodeId, parseMarkdownArtifact, slugify, type MarkdownFileInput } from "./markdownParser";
import type { AgentGEdge, AgentGGraph, AgentGNode, EdgeKind, GraphWarning, NodeKind, ParsedMarkdownArtifact } from "./types";

export function buildGraph(files: MarkdownFileInput[]): AgentGGraph {
  const artifacts = files.map(parseMarkdownArtifact);
  const nodesById = new Map<string, AgentGNode>();
  const warnings: GraphWarning[] = [];
  const duplicateIds = new Set<string>();

  for (const artifact of artifacts) {
    const existing = nodesById.get(artifact.node.id);
    if (existing) {
      duplicateIds.add(artifact.node.id);
      warnings.push({
        code: "duplicate-node",
        message: `Duplicate ${artifact.node.kind} name "${artifact.node.name}" also appears in ${existing.source?.relativePath}.`,
        nodeId: artifact.node.id,
        source: artifact.node.source
      });
      continue;
    }
    nodesById.set(artifact.node.id, artifact.node);
  }

  const edges: AgentGEdge[] = [];
  const missingTargetNodes = new Map<string, AgentGNode>();

  for (const artifact of artifacts) {
    if (duplicateIds.has(artifact.node.id)) {
      continue;
    }
    addNamedEdges(edges, warnings, nodesById, missingTargetNodes, artifact, artifact.handoffs, "agent", "handoff", "handoff");
    addNamedEdges(edges, warnings, nodesById, missingTargetNodes, artifact, artifact.tools, "tool", "uses-tool", "tool");
    addNamedEdges(edges, warnings, nodesById, missingTargetNodes, artifact, artifact.skills, "skill", "declares-skill", "skill");
    addReferenceEdges(edges, nodesById, artifact);
  }

  const connected = new Set<string>();
  for (const edge of edges) {
    connected.add(edge.source);
    connected.add(edge.target);
  }

  for (const node of nodesById.values()) {
    if (node.kind !== "doc" && !connected.has(node.id)) {
      warnings.push({
        code: "orphan-node",
        message: `${node.kind} "${node.name}" has no graph relationships.`,
        nodeId: node.id,
        source: node.source
      });
    }
  }

  return {
    nodes: [...nodesById.values(), ...missingTargetNodes.values()],
    edges,
    warnings,
    scannedFileCount: files.length
  };
}

function addNamedEdges(
  edges: AgentGEdge[],
  warnings: GraphWarning[],
  nodesById: Map<string, AgentGNode>,
  missingTargetNodes: Map<string, AgentGNode>,
  artifact: ParsedMarkdownArtifact,
  names: string[],
  targetKind: NodeKind,
  edgeKind: EdgeKind,
  label: string
): void {
  for (const name of names) {
    const targetId = makeNodeId(targetKind, name);
    const unresolved = !nodesById.has(targetId);
    if (unresolved && !missingTargetNodes.has(targetId)) {
      missingTargetNodes.set(targetId, {
        id: targetId,
        name,
        kind: targetKind,
        metadata: {},
        description: "Referenced but not found in scanned markdown files."
      });
    }
    if (unresolved) {
      warnings.push({
        code: "missing-target",
        message: `${artifact.node.name} references missing ${targetKind} "${name}".`,
        nodeId: artifact.node.id,
        source: artifact.node.source
      });
    }
    edges.push({
      id: `${artifact.node.id}->${targetId}:${edgeKind}`,
      source: artifact.node.id,
      target: targetId,
      kind: edgeKind,
      label,
      unresolved
    });
  }
}

function addReferenceEdges(edges: AgentGEdge[], nodesById: Map<string, AgentGNode>, artifact: ParsedMarkdownArtifact): void {
  if (!artifact.node.source) {
    return;
  }

  const currentDir = path.posix.dirname(artifact.node.source.relativePath);
  for (const reference of artifact.references) {
    const normalizedReference = path.posix.normalize(path.posix.join(currentDir, reference));
    const target = [...nodesById.values()].find((node) => node.source?.relativePath === normalizedReference);
    if (!target) {
      continue;
    }
    edges.push({
      id: `${artifact.node.id}->${target.id}:references:${slugify(reference)}`,
      source: artifact.node.id,
      target: target.id,
      kind: "references",
      label: "references"
    });
  }
}
