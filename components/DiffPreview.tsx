"use client";

import { useState } from "react";

interface DiffPreviewProps {
  filePath: string;
  oldContent: string;
  newContent: string;
  onConfirm: (editedContent: string) => void;
  onCancel: () => void;
}

export default function DiffPreview({
  filePath,
  oldContent,
  newContent,
  onConfirm,
  onCancel,
}: DiffPreviewProps) {
  const [editedContent, setEditedContent] = useState(newContent);
  const [isEditing, setIsEditing] = useState(false);

  const oldLines = oldContent.split("\n");
  const newLines = editedContent.split("\n");

  // Simple line-by-line diff
  const maxLines = Math.max(oldLines.length, newLines.length);
  let added = 0;
  let removed = 0;

  for (let i = 0; i < maxLines; i++) {
    if (i >= oldLines.length) added++;
    else if (i >= newLines.length) removed++;
    else if (oldLines[i] !== newLines[i]) {
      added++;
      removed++;
    }
  }

  const fileName = filePath.split("/").pop() || filePath;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-guardian-card border border-guardian-border rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-guardian-border">
          <h3 className="text-lg font-semibold text-guardian-text">
            Here&apos;s what will change
          </h3>
          <p className="text-sm text-guardian-muted mt-1">
            {removed} lines removed, {added} lines added in{" "}
            <span className="text-guardian-accent">{fileName}</span>
          </p>
        </div>

        {/* Diff content */}
        <div className="flex-1 overflow-auto p-4">
          {isEditing ? (
            <textarea
              value={editedContent}
              onChange={(e) => setEditedContent(e.target.value)}
              className="w-full h-full min-h-[300px] bg-guardian-bg border border-guardian-border rounded-lg p-4 font-mono text-sm text-guardian-text resize-none"
              aria-label="Edit code before applying"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Old code */}
              <div>
                <div className="text-xs font-semibold text-guardian-red mb-2">
                  Before
                </div>
                <pre className="bg-guardian-bg border border-guardian-border rounded-lg p-3 text-xs font-mono overflow-x-auto text-guardian-muted max-h-[400px] overflow-y-auto">
                  {oldContent || "(empty file)"}
                </pre>
              </div>
              {/* New code */}
              <div>
                <div className="text-xs font-semibold text-guardian-green mb-2">
                  After
                </div>
                <pre className="bg-guardian-bg border border-guardian-border rounded-lg p-3 text-xs font-mono overflow-x-auto text-guardian-text max-h-[400px] overflow-y-auto">
                  {editedContent}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-guardian-border flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="text-sm text-guardian-accent hover:underline min-h-[44px] px-3"
          >
            {isEditing ? "Show side-by-side" : "Edit before saving"}
          </button>
          <div className="flex-1" />
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm text-guardian-muted hover:text-guardian-text border border-guardian-border rounded-lg min-h-[44px] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(editedContent)}
            className="px-6 py-2 text-sm font-semibold bg-guardian-accent hover:bg-blue-500 text-white rounded-lg min-h-[44px] transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
