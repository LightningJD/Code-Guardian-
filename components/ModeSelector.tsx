"use client";

import { Mode, MODES } from "@/lib/types";

interface ModeSelectorProps {
  selectedMode: Mode;
  onSelectMode: (mode: Mode) => void;
}

export default function ModeSelector({ selectedMode, onSelectMode }: ModeSelectorProps) {
  return (
    <div className="w-full">
      <p className="text-sm text-guardian-muted mb-3 px-1">
        What do you need help with?
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;
          return (
            <button
              key={mode.id}
              onClick={() => onSelectMode(mode.id)}
              className={`
                p-4 rounded-xl border-2 text-left transition-all min-h-[44px]
                ${
                  isSelected
                    ? "border-guardian-accent bg-guardian-accent/10 shadow-lg shadow-guardian-accent/10"
                    : "border-guardian-border bg-guardian-card hover:border-guardian-muted"
                }
              `}
              aria-pressed={isSelected}
              aria-label={`${mode.name}: ${mode.description}`}
            >
              <div className="text-2xl mb-1">{mode.icon}</div>
              <div className="font-semibold text-guardian-text text-sm mb-1">
                {mode.name}
              </div>
              <div className="text-xs text-guardian-muted leading-snug">
                {mode.description}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
