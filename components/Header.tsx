"use client";

import { Mode, MODES } from "@/lib/types";

interface HeaderProps {
  mode: Mode;
  hasMessages: boolean;
  onStartOver: () => void;
}

export default function Header({ mode, hasMessages, onStartOver }: HeaderProps) {
  const modeConfig = MODES.find((m) => m.id === mode);

  return (
    <header className="sticky top-0 z-30 bg-guardian-bg/95 backdrop-blur-sm border-b border-guardian-border">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl" role="img" aria-label="Shield">
            🛡️
          </span>
          <div>
            <h1 className="text-lg font-bold text-guardian-text leading-tight">
              Code Guardian
            </h1>
            <p className="text-xs text-guardian-muted leading-tight">
              Your code&apos;s bodyguard
            </p>
          </div>
          {modeConfig && (
            <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-guardian-card border border-guardian-border text-guardian-muted">
              {modeConfig.icon} {modeConfig.name}
            </span>
          )}
        </div>

        {hasMessages && (
          <button
            onClick={onStartOver}
            className="px-3 py-1.5 text-sm rounded-lg bg-guardian-card border border-guardian-border text-guardian-muted hover:text-guardian-text hover:border-guardian-accent transition-colors min-h-[44px] min-w-[44px] flex items-center"
            aria-label="Start a new conversation"
          >
            Start Over
          </button>
        )}
      </div>
    </header>
  );
}
