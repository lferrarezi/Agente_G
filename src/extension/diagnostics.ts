import * as vscode from "vscode";
import type { AgentGGraph, GraphWarning } from "../core/types";

export class AgentGDiagnostics {
  private readonly collection = vscode.languages.createDiagnosticCollection("agente-g");

  update(graph: AgentGGraph): void {
    this.collection.clear();
    const byUri = new Map<string, vscode.Diagnostic[]>();

    for (const warning of graph.warnings) {
      if (!warning.source) {
        continue;
      }
      const uri = vscode.Uri.file(`${warning.source.workspacePath}/${warning.source.relativePath}`);
      const diagnostics = byUri.get(uri.toString()) ?? [];
      diagnostics.push(toDiagnostic(warning));
      byUri.set(uri.toString(), diagnostics);
    }

    for (const [uriString, diagnostics] of byUri) {
      this.collection.set(vscode.Uri.parse(uriString), diagnostics);
    }
  }

  dispose(): void {
    this.collection.dispose();
  }
}

function toDiagnostic(warning: GraphWarning): vscode.Diagnostic {
  const diagnostic = new vscode.Diagnostic(
    new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 1)),
    warning.message,
    warning.code === "missing-target" ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Information
  );
  diagnostic.code = warning.code;
  diagnostic.source = "Agente G";
  return diagnostic;
}
