import { DiffSummary, Mode } from "./types";
import { scanCodeForSecurity } from "./securityScanner";

export function analyzeDiff(codeContent: string, mode: Mode): DiffSummary {
  const lines = codeContent.split("\n").filter((l) => l.trim().length > 0);
  const totalLines = lines.length;

  const newImports = lines.filter(
    (l) => l.trim().startsWith("import ") || l.trim().startsWith("require(") || l.includes(" require(")
  ).length;

  const newCodeUnits = lines.filter((l) => {
    const trimmed = l.trim();
    return (
      trimmed.startsWith("function ") ||
      trimmed.match(/^(?:export\s+)?(?:const|let|var)\s+\w+\s*=\s*\(/) ||
      trimmed.startsWith("class ") ||
      trimmed.startsWith("export default function") ||
      trimmed.startsWith("export default class") ||
      trimmed.startsWith("export function ")
    );
  }).length;

  let estimatedImpact: DiffSummary["estimatedImpact"];
  if (totalLines <= 10) estimatedImpact = "Small change";
  else if (totalLines <= 40) estimatedImpact = "Medium change";
  else estimatedImpact = "Large change";

  const warnings: string[] = [];

  if (mode === "bug-fix" && totalLines > 20) {
    warnings.push("⚠️ That's a lot of changes for a fix. Review carefully.");
  }

  if (mode === "design-change" && newCodeUnits > 0) {
    warnings.push(
      "⚠️ A design change usually doesn't need new code. Something may have been rebuilt instead of moved."
    );
  }

  if (newImports > 3) {
    warnings.push("⚠️ Several new imports added. Make sure these are all necessary.");
  }

  const securityFlags = scanCodeForSecurity(codeContent);

  return { totalLines, newImports, newCodeUnits, estimatedImpact, warnings, securityFlags };
}

export function extractCodeBlocks(text: string): string[] {
  const blocks: string[] = [];
  const regex = /```[\w]*\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    blocks.push(match[1]);
  }
  return blocks;
}
