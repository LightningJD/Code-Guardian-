"use client";

import { SelectedFile } from "@/lib/types";

interface FileChipsProps {
  files: SelectedFile[];
  onRemove: (path: string) => void;
}

export default function FileChips({ files, onRemove }: FileChipsProps) {
  if (files.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 px-4 py-2">
      <span className="text-xs text-guardian-muted self-center">
        Code Guardian can see:
      </span>
      {files.map((file) => {
        // Show just the filename, not the full path
        const fileName = file.path.split("/").pop() || file.path;
        return (
          <span
            key={file.path}
            className="inline-flex items-center gap-1 bg-guardian-surface border border-guardian-border rounded-full px-3 py-1 text-xs text-guardian-text"
          >
            <span className="truncate max-w-[120px]" title={file.path}>
              {fileName}
            </span>
            <button
              onClick={() => onRemove(file.path)}
              className="text-guardian-muted hover:text-guardian-red ml-1 min-w-[20px] min-h-[20px] flex items-center justify-center"
              aria-label={`Remove ${fileName}`}
            >
              ✕
            </button>
          </span>
        );
      })}
    </div>
  );
}
