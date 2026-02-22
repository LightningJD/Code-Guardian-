"use client";

import { useState } from "react";
import { StagedChange } from "@/lib/types";

interface CommitModalProps {
  changes: StagedChange[];
  suggestedMessage: string;
  repo: string;
  branch: string;
  onConfirm: (message: string) => void;
  onCancel: () => void;
  isPushing: boolean;
}

export default function CommitModal({
  changes,
  suggestedMessage,
  repo,
  branch,
  onConfirm,
  onCancel,
  isPushing,
}: CommitModalProps) {
  const [message, setMessage] = useState(suggestedMessage);

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div
        className="bg-guardian-card border border-guardian-border rounded-xl max-w-lg w-full"
        role="dialog"
        aria-modal="true"
        aria-label="Push changes to GitHub"
      >
        <div className="p-4 border-b border-guardian-border">
          <h3 className="text-lg font-semibold text-guardian-text">
            Push Changes to GitHub
          </h3>
          <p className="text-sm text-guardian-muted mt-1">
            Saving to{" "}
            <span className="text-guardian-accent">{repo}</span> on{" "}
            <span className="text-guardian-accent">{branch}</span>
          </p>
        </div>

        <div className="p-4 space-y-4">
          {/* Changed files list */}
          <div>
            <div className="text-xs font-semibold text-guardian-muted mb-2 uppercase">
              Files being changed
            </div>
            {changes.map((c) => (
              <div
                key={c.path}
                className="text-sm text-guardian-text py-1 flex items-center gap-2"
              >
                <span className="text-guardian-muted">📄</span>
                <span className="truncate">{c.path}</span>
                <span className="text-xs text-guardian-muted ml-auto whitespace-nowrap">
                  <span className="text-guardian-green">+{c.linesAdded}</span>
                  {" / "}
                  <span className="text-guardian-red">-{c.linesRemoved}</span>
                </span>
              </div>
            ))}
          </div>

          {/* Commit message */}
          <div>
            <label
              htmlFor="commit-message"
              className="text-xs font-semibold text-guardian-muted mb-2 block uppercase"
            >
              Describe what you changed
            </label>
            <textarea
              id="commit-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="w-full bg-guardian-bg border border-guardian-border rounded-lg px-3 py-2 text-sm text-guardian-text resize-none"
              placeholder="We suggested one for you..."
              aria-label="Commit message"
            />
            <p className="text-[10px] text-guardian-muted mt-1">
              This message shows up in your project&apos;s history.
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-guardian-border flex gap-3 justify-end">
          <button
            onClick={onCancel}
            disabled={isPushing}
            className="px-4 py-2 text-sm text-guardian-muted hover:text-guardian-text border border-guardian-border rounded-lg min-h-[44px] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(message)}
            disabled={isPushing || !message.trim()}
            className="px-6 py-2 text-sm font-semibold bg-guardian-green hover:bg-emerald-400 text-guardian-bg rounded-lg min-h-[44px] transition-colors disabled:opacity-50"
          >
            {isPushing ? "Pushing..." : "Push to GitHub"}
          </button>
        </div>
      </div>
    </div>
  );
}
