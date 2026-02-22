"use client";

import { useEffect, useRef, useState } from "react";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";
import python from "highlight.js/lib/languages/python";

hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("jsx", javascript);
hljs.registerLanguage("tsx", typescript);
hljs.registerLanguage("html", xml);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("css", css);
hljs.registerLanguage("json", json);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("sh", bash);
hljs.registerLanguage("python", python);

interface CodeBlockProps {
  code: string;
  language?: string;
  onApplyToFile?: (code: string) => void;
  hasGitHub?: boolean;
}

export default function CodeBlock({
  code,
  language,
  onApplyToFile,
  hasGitHub,
}: CodeBlockProps) {
  const codeRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (codeRef.current) {
      try {
        if (language && hljs.getLanguage(language)) {
          codeRef.current.innerHTML = hljs.highlight(code, { language }).value;
        } else {
          const result = hljs.highlightAuto(code);
          codeRef.current.innerHTML = result.value;
        }
      } catch {
        codeRef.current.textContent = code;
      }
    }
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="relative group rounded-lg bg-[#1e1e1e] border border-guardian-border overflow-hidden my-2">
      <div className="flex items-center justify-between px-3 py-1.5 bg-guardian-card/50 border-b border-guardian-border gap-2">
        <span className="text-xs text-guardian-muted">
          {language || "code"}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="text-xs px-2 py-1 rounded bg-guardian-card border border-guardian-border text-guardian-muted hover:text-guardian-text transition-colors min-h-[28px]"
            aria-label="Copy code to clipboard"
          >
            {copied ? "Copied!" : "Copy Code"}
          </button>
          {hasGitHub && onApplyToFile && (
            <button
              onClick={() => onApplyToFile(code)}
              className="text-xs px-2 py-1 rounded bg-guardian-accent/20 border border-guardian-accent/30 text-guardian-accent hover:bg-guardian-accent/30 transition-colors min-h-[28px]"
              aria-label="Save this change to your project"
            >
              Apply to File
            </button>
          )}
        </div>
      </div>
      <pre className="p-3 overflow-x-auto text-sm leading-relaxed">
        <code ref={codeRef} className="text-guardian-text">
          {code}
        </code>
      </pre>
    </div>
  );
}
