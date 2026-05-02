import { describe, expect, it } from "vitest";
import { buildGraph } from "../src/core/graphBuilder";

describe("buildGraph", () => {
  it("builds handoff and tool edges with missing target diagnostics", () => {
    const graph = buildGraph([
      {
        workspacePath: "/workspace",
        relativePath: ".agents/a.agent.md",
        content: `---
name: a
tools:
  - search
handoffs:
  - b
  - missing-agent
---`
      },
      {
        workspacePath: "/workspace",
        relativePath: ".agents/b.agent.md",
        content: `---
name: b
---`
      }
    ]);

    expect(graph.nodes.map((node) => node.id)).toContain("agent:a");
    expect(graph.nodes.map((node) => node.id)).toContain("agent:b");
    expect(graph.nodes.map((node) => node.id)).toContain("tool:search");
    expect(graph.edges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "agent:a", target: "agent:b", kind: "handoff", unresolved: false }),
        expect.objectContaining({ source: "agent:a", target: "agent:missing-agent", kind: "handoff", unresolved: true }),
        expect.objectContaining({ source: "agent:a", target: "tool:search", kind: "uses-tool", unresolved: true })
      ])
    );
    expect(graph.warnings.map((warning) => warning.code)).toContain("missing-target");
  });

  it("reports duplicate node names and skips duplicate edges", () => {
    const graph = buildGraph([
      {
        workspacePath: "/workspace",
        relativePath: ".agents/a.agent.md",
        content: "---\nname: same\n---"
      },
      {
        workspacePath: "/workspace",
        relativePath: ".agents/nested/a.agent.md",
        content: "---\nname: same\n---"
      }
    ]);

    expect(graph.nodes.filter((node) => node.id === "agent:same")).toHaveLength(1);
    expect(graph.warnings).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "duplicate-node" })])
    );
  });
});
