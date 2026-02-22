import { Mode } from "./types";

const MODE_LABELS: Record<Mode, string> = {
  "bug-fix": "Bug Fix",
  "new-feature": "New Feature",
  "design-change": "Design Change",
};

export function shouldReinforce(userMessageCount: number): boolean {
  return userMessageCount > 5;
}

export function getReinforcement(mode: Mode): string {
  return `\n\n[SYSTEM REMINDER: You are in ${MODE_LABELS[mode]} mode. Follow ALL Core Rules, Security Rules, and mode-specific rules. Use the structured response format including the security section (<analysis>, <approach>, <untouched>, <risks>, <confidence>, <security>, <code>, <verify>). Do not skip any sections. Minimal changes only. Ask before creating anything new. Perform your silent self-review and security review.]`;
}
