"use client";

import { useState } from "react";
import { ParsedSection } from "@/lib/types";
import { getConfidenceLevel } from "@/lib/parseResponse";
import CodeBlock from "./CodeBlock";

interface ResponseSectionProps {
  section: ParsedSection;
  hasGitHub?: boolean;
  onApplyCode?: (code: string) => void;
}

function renderContent(
  content: string,
  sectionId: string,
  hasGitHub?: boolean,
  onApplyCode?: (code: string) => void
) {
  // For code sections, extract and render code blocks
  if (sectionId === "code") {
    const parts: React.ReactNode[] = [];
    const regex = /```(\w*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;
    let key = 0;

    while ((match = regex.exec(content)) !== null) {
      // Text before code block
      if (match.index > lastIndex) {
        parts.push(
          <p
            key={key++}
            className="text-sm text-guardian-text whitespace-pre-wrap"
          >
            {content.slice(lastIndex, match.index).trim()}
          </p>
        );
      }
      parts.push(
        <CodeBlock
          key={key++}
          code={match[2].trim()}
          language={match[1]}
          hasGitHub={hasGitHub}
          onApplyToFile={onApplyCode}
        />
      );
      lastIndex = match.index + match[0].length;
    }

    // Remaining text after last code block
    if (lastIndex < content.length) {
      const remaining = content.slice(lastIndex).trim();
      if (remaining) {
        if (
          remaining.includes("import ") ||
          remaining.includes("function ") ||
          remaining.includes("const ")
        ) {
          parts.push(
            <CodeBlock
              key={key++}
              code={remaining}
              hasGitHub={hasGitHub}
              onApplyToFile={onApplyCode}
            />
          );
        } else {
          parts.push(
            <p
              key={key++}
              className="text-sm text-guardian-text whitespace-pre-wrap"
            >
              {remaining}
            </p>
          );
        }
      }
    }

    // If no code blocks were found, treat the whole content as code
    if (parts.length === 0) {
      return (
        <CodeBlock
          code={content}
          hasGitHub={hasGitHub}
          onApplyToFile={onApplyCode}
        />
      );
    }

    return <>{parts}</>;
  }

  // For other sections, render as text
  return (
    <div className="text-sm text-guardian-text/90 whitespace-pre-wrap leading-relaxed">
      {content}
    </div>
  );
}

export default function ResponseSection({
  section,
  hasGitHub,
  onApplyCode,
}: ResponseSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  // Color coding for confidence
  let headerAccent = "border-guardian-border";
  if (section.id === "confidence") {
    const level = getConfidenceLevel(section.content);
    if (level === "high") headerAccent = "border-guardian-green";
    else if (level === "medium") headerAccent = "border-guardian-yellow";
    else if (level === "low") headerAccent = "border-guardian-red";
  }

  // Color coding for security
  if (section.id === "security") {
    const lower = section.content.toLowerCase();
    if (
      lower.includes("no security concerns") ||
      lower.includes("no concerns")
    ) {
      headerAccent = "border-guardian-green";
    } else {
      headerAccent = "border-guardian-red";
    }
  }

  return (
    <div
      className={`rounded-lg border-l-4 ${headerAccent} bg-guardian-card/50 overflow-hidden mb-2`}
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-2.5 flex items-center gap-2 text-left hover:bg-guardian-card/80 transition-colors min-h-[44px]"
        aria-expanded={isExpanded}
        aria-label={`${section.label} section`}
      >
        <span className="text-base">{section.icon}</span>
        <span className="text-sm font-semibold text-guardian-text flex-1">
          {section.label}
        </span>
        <span
          className={`text-guardian-muted text-xs transition-transform ${
            isExpanded ? "rotate-180" : ""
          }`}
        >
          ▼
        </span>
      </button>

      {isExpanded && (
        <div className="px-4 pb-3">
          {renderContent(section.content, section.id, hasGitHub, onApplyCode)}
        </div>
      )}
    </div>
  );
}
