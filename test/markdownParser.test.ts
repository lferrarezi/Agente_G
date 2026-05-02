import { describe, expect, it } from "vitest";
import { parseMarkdownArtifact } from "../src/core/markdownParser";

describe("parseMarkdownArtifact", () => {
  it("parses an agent frontmatter block", () => {
    const artifact = parseMarkdownArtifact({
      workspacePath: "/workspace",
      relativePath: ".agents/01-orchestration/workflow-router.agent.md",
      content: `---
name: workflow-router
description: Routes workflow decisions.
group: 01-orchestration
role_type: orchestrator
tools:
  - codebase
  - search
handoffs:
  - quality-gate-controller
---

# Workflow Router
See [gate](quality-gate-controller.agent.md).
`
    });

    expect(artifact.node).toMatchObject({
      id: "agent:workflow-router",
      name: "workflow-router",
      kind: "agent",
      group: "01-orchestration",
      roleType: "orchestrator"
    });
    expect(artifact.tools).toEqual(["codebase", "search"]);
    expect(artifact.handoffs).toEqual(["quality-gate-controller"]);
    expect(artifact.references).toEqual(["quality-gate-controller.agent.md"]);
  });

  it("infers skill names from SKILL.md folders", () => {
    const artifact = parseMarkdownArtifact({
      workspacePath: "/workspace",
      relativePath: ".agents/skills/mempack-compress/SKILL.md",
      content: `---
description: Compress memory packs.
---
# Skill
`
    });

    expect(artifact.node.id).toBe("skill:mempack-compress");
    expect(artifact.node.name).toBe("mempack-compress");
    expect(artifact.node.kind).toBe("skill");
  });
});
