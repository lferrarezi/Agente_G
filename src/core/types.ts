export type NodeKind = "agent" | "skill" | "tool" | "gate" | "doc";

export type EdgeKind = "handoff" | "uses-tool" | "declares-skill" | "references";

export interface SourceLocation {
  workspacePath: string;
  relativePath: string;
}

export interface AgentGNode {
  id: string;
  name: string;
  kind: NodeKind;
  description?: string;
  group?: string;
  roleType?: string;
  source?: SourceLocation;
  metadata: Record<string, unknown>;
}

export interface AgentGEdge {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
  label: string;
  unresolved?: boolean;
}

export interface ParsedMarkdownArtifact {
  node: AgentGNode;
  handoffs: string[];
  tools: string[];
  skills: string[];
  references: string[];
}

export interface GraphWarning {
  code: "duplicate-node" | "missing-target" | "orphan-node";
  message: string;
  nodeId?: string;
  source?: SourceLocation;
}

export interface AgentGGraph {
  nodes: AgentGNode[];
  edges: AgentGEdge[];
  warnings: GraphWarning[];
  scannedFileCount: number;
}
