"use client";

import { useMemo } from "react";
import { ChatMessage as ChatMessageType, Mode } from "@/lib/types";
import { parseResponse } from "@/lib/parseResponse";
import { analyzeDiff, extractCodeBlocks } from "@/lib/diffAnalyzer";
import ResponseSection from "./ResponseSection";
import DiffSummary from "./DiffSummary";

interface ChatMessageProps {
  message: ChatMessageType;
  mode: Mode;
  hasGitHub?: boolean;
  onApplyCode?: (code: string) => void;
}

export default function ChatMessage({
  message,
  mode,
  hasGitHub,
  onApplyCode,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  const parsed = useMemo(() => {
    if (isUser) return null;
    return parseResponse(message.content);
  }, [isUser, message.content]);

  const diffSummary = useMemo(() => {
    if (isUser) return null;
    const codeBlocks = extractCodeBlocks(message.content);
    if (codeBlocks.length === 0) return null;
    const allCode = codeBlocks.join("\n");
    return analyzeDiff(allCode, mode);
  }, [isUser, message.content, mode]);

  if (isUser) {
    return (
      <div className="flex justify-end mb-4 px-4">
        <div className="max-w-[85%] lg:max-w-[70%]">
          <div className="bg-guardian-accent/20 border border-guardian-accent/30 rounded-2xl rounded-br-md px-4 py-3">
            <p className="text-sm text-guardian-text whitespace-pre-wrap">
              {message.content}
            </p>
          </div>

          {/* Image thumbnails */}
          {message.images && message.images.length > 0 && (
            <div className="flex gap-2 mt-2 justify-end flex-wrap">
              {message.images.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`Uploaded image ${i + 1}`}
                  className="w-20 h-20 object-cover rounded-lg border border-guardian-border"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex justify-start mb-4 px-4">
      <div className="max-w-[95%] lg:max-w-[85%] w-full">
        {parsed && parsed.sections.length > 0 ? (
          <div className="space-y-1">
            {parsed.sections.map((section) => (
              <ResponseSection
                key={section.id}
                section={section}
                hasGitHub={hasGitHub}
                onApplyCode={onApplyCode}
              />
            ))}
            {diffSummary && <DiffSummary summary={diffSummary} />}
          </div>
        ) : (
          /* Raw fallback */
          <div className="bg-guardian-card/50 border border-guardian-border rounded-2xl rounded-bl-md px-4 py-3">
            <div className="text-sm text-guardian-text whitespace-pre-wrap leading-relaxed">
              {message.content}
            </div>
            {diffSummary && <DiffSummary summary={diffSummary} />}
          </div>
        )}
      </div>
    </div>
  );
}
