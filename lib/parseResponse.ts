import { ParsedResponse, ParsedSection } from "./types";

const SECTION_MAP: { tag: string; id: string; label: string; icon: string }[] = [
  { tag: "analysis", id: "analysis", label: "What's Going On", icon: "🔍" },
  { tag: "approach", id: "approach", label: "The Plan", icon: "🔧" },
  { tag: "untouched", id: "untouched", label: "What's NOT Changing", icon: "🚫" },
  { tag: "risks", id: "risks", label: "Watch Out For", icon: "⚠️" },
  { tag: "confidence", id: "confidence", label: "How Sure Am I", icon: "📊" },
  { tag: "security", id: "security", label: "Is It Secure?", icon: "🔒" },
  { tag: "code", id: "code", label: "The Code Changes", icon: "💻" },
  { tag: "verify", id: "verify", label: "How to Check It Worked", icon: "✅" },
];

function strictParse(text: string): ParsedSection[] | null {
  const sections: ParsedSection[] = [];

  for (const { tag, id, label, icon } of SECTION_MAP) {
    const regex = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i");
    const match = text.match(regex);
    if (match) {
      sections.push({ id, label, icon, content: match[1].trim() });
    }
  }

  return sections.length >= 3 ? sections : null;
}

function fuzzyParse(text: string): ParsedSection[] | null {
  const sections: ParsedSection[] = [];
  const patterns: { id: string; label: string; icon: string; regex: RegExp }[] = [
    { id: "analysis", label: "What's Going On", icon: "🔍", regex: /(?:^|\n)#+\s*(?:analysis|what's happening|what's going on)[:\s]*\n([\s\S]*?)(?=\n#+\s|\n---|\n\*\*(?:approach|untouched|risks|confidence|security|code|verify)|$)/i },
    { id: "approach", label: "The Plan", icon: "🔧", regex: /(?:^|\n)#+\s*(?:approach|the plan|what i'm changing)[:\s]*\n([\s\S]*?)(?=\n#+\s|\n---|\n\*\*(?:untouched|risks|confidence|security|code|verify)|$)/i },
    { id: "untouched", label: "What's NOT Changing", icon: "🚫", regex: /(?:^|\n)#+\s*(?:untouched|what's not changing|not modifying)[:\s]*\n([\s\S]*?)(?=\n#+\s|\n---|\n\*\*(?:risks|confidence|security|code|verify)|$)/i },
    { id: "risks", label: "Watch Out For", icon: "⚠️", regex: /(?:^|\n)#+\s*(?:risks|watch out|potential issues)[:\s]*\n([\s\S]*?)(?=\n#+\s|\n---|\n\*\*(?:confidence|security|code|verify)|$)/i },
    { id: "confidence", label: "How Sure Am I", icon: "📊", regex: /(?:^|\n)#+\s*(?:confidence|how sure)[:\s]*\n([\s\S]*?)(?=\n#+\s|\n---|\n\*\*(?:security|code|verify)|$)/i },
    { id: "security", label: "Is It Secure?", icon: "🔒", regex: /(?:^|\n)#+\s*(?:security|is it secure)[:\s]*\n([\s\S]*?)(?=\n#+\s|\n---|\n\*\*(?:code|verify)|$)/i },
    { id: "code", label: "The Code Changes", icon: "💻", regex: /(?:^|\n)#+\s*(?:code|code changes|the code)[:\s]*\n([\s\S]*?)(?=\n#+\s|\n---|\n\*\*verify|$)/i },
    { id: "verify", label: "How to Check It Worked", icon: "✅", regex: /(?:^|\n)#+\s*(?:verify|verification|how to (?:check|test))[:\s]*\n([\s\S]*?)$/i },
  ];

  for (const { id, label, icon, regex } of patterns) {
    const match = text.match(regex);
    if (match) {
      sections.push({ id, label, icon, content: match[1].trim() });
    }
  }

  return sections.length >= 3 ? sections : null;
}

function keywordParse(text: string): ParsedSection[] | null {
  const sections: ParsedSection[] = [];
  const keywords: { id: string; label: string; icon: string; patterns: string[] }[] = [
    { id: "analysis", label: "What's Going On", icon: "🔍", patterns: ["analysis", "what's happening", "understanding", "problem"] },
    { id: "approach", label: "The Plan", icon: "🔧", patterns: ["approach", "plan", "changing", "solution"] },
    { id: "untouched", label: "What's NOT Changing", icon: "🚫", patterns: ["untouched", "not changing", "not modifying", "leaving alone"] },
    { id: "risks", label: "Watch Out For", icon: "⚠️", patterns: ["risk", "warning", "watch out", "caution", "side effect"] },
    { id: "confidence", label: "How Sure Am I", icon: "📊", patterns: ["confidence", "how sure", "certainty"] },
    { id: "security", label: "Is It Secure?", icon: "🔒", patterns: ["security", "secure", "authentication", "authorization", "vulnerability"] },
    { id: "code", label: "The Code Changes", icon: "💻", patterns: ["```"] },
    { id: "verify", label: "How to Check It Worked", icon: "✅", patterns: ["verify", "test", "check it worked", "validation"] },
  ];

  const paragraphs = text.split(/\n\n+/);
  const used = new Set<number>();

  for (const { id, label, icon, patterns: kws } of keywords) {
    for (let i = 0; i < paragraphs.length; i++) {
      if (used.has(i)) continue;
      const lower = paragraphs[i].toLowerCase();
      if (kws.some((k) => lower.includes(k))) {
        sections.push({ id, label, icon, content: paragraphs[i].trim() });
        used.add(i);
        break;
      }
    }
  }

  return sections.length >= 2 ? sections : null;
}

export function parseResponse(text: string): ParsedResponse {
  const strict = strictParse(text);
  if (strict) return { sections: strict, raw: text };

  const fuzzy = fuzzyParse(text);
  if (fuzzy) return { sections: fuzzy, raw: text };

  const keyword = keywordParse(text);
  if (keyword) return { sections: keyword, raw: text };

  return { sections: [], raw: text };
}

export function getConfidenceLevel(text: string): "high" | "medium" | "low" | null {
  const lower = text.toLowerCase();
  if (lower.includes("high")) return "high";
  if (lower.includes("medium")) return "medium";
  if (lower.includes("low")) return "low";
  return null;
}
