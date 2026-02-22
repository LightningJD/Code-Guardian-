"use client";

import { useState } from "react";
import { Mode, MODES } from "@/lib/types";
import { signOut } from "next-auth/react";

interface HeaderProps {
  mode: Mode;
  hasMessages: boolean;
  onStartOver: () => void;
  user?: {
    name?: string | null;
    image?: string | null;
    githubUsername?: string;
  } | null;
  repo?: string;
  branch?: string;
}

export default function Header({
  mode,
  hasMessages,
  onStartOver,
  user,
  repo,
  branch,
}: HeaderProps) {
  const modeConfig = MODES.find((m) => m.id === mode);
  const [showMenu, setShowMenu] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-guardian-bg/95 backdrop-blur-sm border-b border-guardian-border">
      <div className="max-w-full mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-2xl flex-shrink-0" role="img" aria-label="Shield">
            🛡️
          </span>
          <div className="hidden sm:block">
            <h1 className="text-lg font-bold text-guardian-text leading-tight">
              Code Guardian
            </h1>
            <p className="text-xs text-guardian-muted leading-tight">
              Your code&apos;s bodyguard
            </p>
          </div>
          {modeConfig && (
            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-guardian-card border border-guardian-border text-guardian-muted whitespace-nowrap">
              {modeConfig.icon} {modeConfig.name}
            </span>
          )}
        </div>

        {/* Repo/branch indicator */}
        {repo && (
          <div className="hidden sm:flex items-center gap-1 text-xs text-guardian-muted bg-guardian-surface px-3 py-1 rounded-full border border-guardian-border">
            <span className="text-guardian-accent truncate max-w-[150px]">
              {repo.split("/").pop()}
            </span>
            <span>/</span>
            <span>{branch}</span>
          </div>
        )}

        <div className="flex items-center gap-2 flex-shrink-0">
          {hasMessages && (
            <button
              onClick={onStartOver}
              className="px-3 py-1.5 text-sm rounded-lg bg-guardian-card border border-guardian-border text-guardian-muted hover:text-guardian-text hover:border-guardian-accent transition-colors min-h-[44px] flex items-center"
              aria-label="Start a new conversation"
            >
              Start Over
            </button>
          )}

          {/* User menu */}
          {user && (
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="w-9 h-9 rounded-full overflow-hidden border-2 border-guardian-border hover:border-guardian-accent transition-colors"
                aria-label="Account menu"
              >
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name || "User"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-guardian-surface flex items-center justify-center text-sm text-guardian-muted">
                    {(user.name || "?")[0]}
                  </div>
                )}
              </button>

              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowMenu(false)}
                  />
                  <div className="absolute right-0 top-12 bg-guardian-card border border-guardian-border rounded-lg shadow-xl z-50 w-48 py-1">
                    <div className="px-3 py-2 text-xs text-guardian-muted border-b border-guardian-border">
                      {user.githubUsername || user.name}
                    </div>
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onStartOver();
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-guardian-text hover:bg-guardian-surface transition-colors"
                    >
                      Start Over
                    </button>
                    <button
                      onClick={() => signOut()}
                      className="w-full text-left px-3 py-2 text-sm text-guardian-red hover:bg-guardian-surface transition-colors"
                    >
                      Disconnect GitHub
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
