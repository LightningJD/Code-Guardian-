"use client";

import { DiffSummary as DiffSummaryType } from "@/lib/types";

interface DiffSummaryProps {
  summary: DiffSummaryType;
}

export default function DiffSummary({ summary }: DiffSummaryProps) {
  const hasSecurityIssues = summary.securityFlags.length > 0;

  return (
    <div className="rounded-lg bg-guardian-card/50 border border-guardian-border p-3 my-2 text-xs font-mono">
      <div className="text-guardian-muted font-semibold mb-2 text-sm font-sans">
        📊 Change Summary
      </div>
      <div className="space-y-0.5 text-guardian-muted">
        <div>├── Lines of code in response: {summary.totalLines}</div>
        <div>├── New functions/components created: {summary.newCodeUnits}</div>
        <div>├── Imports added: {summary.newImports}</div>
        <div>
          ├── Security:{" "}
          {hasSecurityIssues ? (
            <span className="text-guardian-red">⚠ Issues found</span>
          ) : (
            <span className="text-guardian-green">✅ No concerns detected</span>
          )}
        </div>
        <div>└── Estimated impact: {summary.estimatedImpact}</div>
      </div>

      {/* Warnings */}
      {summary.warnings.length > 0 && (
        <div className="mt-2 space-y-1">
          {summary.warnings.map((warning, i) => (
            <div
              key={i}
              className="text-guardian-yellow bg-guardian-yellow/10 px-2 py-1 rounded text-xs font-sans"
            >
              {warning}
            </div>
          ))}
        </div>
      )}

      {/* Security flags */}
      {summary.securityFlags.length > 0 && (
        <div className="mt-2 space-y-1">
          {summary.securityFlags.map((flag, i) => (
            <div
              key={i}
              className={`px-2 py-1 rounded text-xs font-sans ${
                flag.level === "red"
                  ? "text-guardian-red bg-guardian-red/10"
                  : "text-guardian-yellow bg-guardian-yellow/10"
              }`}
            >
              {flag.level === "red" ? "🔴" : "⚠️"} {flag.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
