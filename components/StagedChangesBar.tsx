"use client";

import { StagedChange } from "@/lib/types";

interface StagedChangesBarProps {
  changes: StagedChange[];
  onPush: () => void;
  onClear: () => void;
}

export default function StagedChangesBar({
  changes,
  onPush,
  onClear,
}: StagedChangesBarProps) {
  if (changes.length === 0) return null;

  const totalAdded = changes.reduce((s, c) => s + c.linesAdded, 0);
  const totalRemoved = changes.reduce((s, c) => s + c.linesRemoved, 0);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-guardian-card border-t border-guardian-border px-4 py-3 flex items-center gap-3 flex-wrap shadow-lg md:left-72">
      <div className="flex items-center gap-2 flex-1">
        <span className="text-sm font-semibold text-guardian-text">
          {changes.length} file{changes.length !== 1 ? "s" : ""} changed
        </span>
        <span className="text-xs text-guardian-muted">
          <span className="text-guardian-green">+{totalAdded}</span>
          {" / "}
          <span className="text-guardian-red">-{totalRemoved}</span>
        </span>
      </div>
      <button
        onClick={onClear}
        className="text-xs text-guardian-muted hover:text-guardian-text min-h-[44px] px-3"
      >
        Clear all
      </button>
      <button
        onClick={onPush}
        className="px-6 py-2 bg-guardian-green hover:bg-emerald-400 text-guardian-bg font-semibold text-sm rounded-lg min-h-[44px] transition-colors"
      >
        Push Changes to GitHub
      </button>
    </div>
  );
}
