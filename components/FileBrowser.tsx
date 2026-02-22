"use client";

import { useState, useEffect, useCallback } from "react";
import { SelectedFile } from "@/lib/types";

interface TreeItem {
  path: string;
  type: string;
  sha: string;
}

interface FileBrowserProps {
  repo: string;
  branch: string;
  selectedFiles: SelectedFile[];
  onSelectFile: (file: SelectedFile) => void;
  onDeselectFile: (path: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

// Build a nested folder structure from flat path list
function buildFolderTree(items: TreeItem[]) {
  const root: Record<string, unknown> = {};

  for (const item of items) {
    const parts = item.path.split("/");
    let current = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1 && item.type === "blob") {
        current[part] = { __file: true, path: item.path, sha: item.sha };
      } else {
        if (!current[part] || (current[part] as Record<string, unknown>).__file) {
          current[part] = current[part] && !(current[part] as Record<string, unknown>).__file ? current[part] : {};
        }
        current = current[part] as Record<string, unknown>;
      }
    }
  }

  return root;
}

function FolderNode({
  name,
  node,
  selectedPaths,
  onSelect,
  loadingPath,
  depth,
}: {
  name: string;
  node: Record<string, unknown>;
  selectedPaths: Set<string>;
  onSelect: (path: string) => void;
  loadingPath: string | null;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(depth < 1);

  if ((node as Record<string, unknown>).__file) {
    const filePath = (node as Record<string, unknown>).path as string;
    const isSelected = selectedPaths.has(filePath);
    const isLoading = loadingPath === filePath;

    return (
      <button
        onClick={() => onSelect(filePath)}
        className={`w-full text-left px-2 py-1.5 text-sm rounded flex items-center gap-2 min-h-[36px] transition-colors ${
          isSelected
            ? "bg-guardian-accent/20 text-guardian-accent"
            : "text-guardian-text hover:bg-guardian-surface"
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        aria-label={`${isSelected ? "Deselect" : "Select"} file ${name}`}
      >
        <span className="text-guardian-muted text-xs">
          {isLoading ? "..." : "📄"}
        </span>
        <span className="truncate">{name}</span>
        {isSelected && (
          <span className="text-guardian-accent text-xs ml-auto">✓</span>
        )}
      </button>
    );
  }

  // Folder
  const entries = Object.entries(node).sort(([, a], [, b]) => {
    const aIsFile = (a as Record<string, unknown>).__file;
    const bIsFile = (b as Record<string, unknown>).__file;
    if (aIsFile && !bIsFile) return 1;
    if (!aIsFile && bIsFile) return -1;
    return 0;
  });

  return (
    <div>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left px-2 py-1.5 text-sm text-guardian-muted hover:text-guardian-text hover:bg-guardian-surface rounded flex items-center gap-2 min-h-[36px] transition-colors"
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        aria-expanded={expanded}
        aria-label={`${expanded ? "Collapse" : "Expand"} folder ${name}`}
      >
        <span className="text-xs">{expanded ? "📂" : "📁"}</span>
        <span className="font-medium">{name}</span>
      </button>
      {expanded && (
        <div>
          {entries.map(([childName, childNode]) => (
            <FolderNode
              key={childName}
              name={childName}
              node={childNode as Record<string, unknown>}
              selectedPaths={selectedPaths}
              onSelect={onSelect}
              loadingPath={loadingPath}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FileBrowser({
  repo,
  branch,
  selectedFiles,
  onSelectFile,
  onDeselectFile,
  isOpen,
  onClose,
}: FileBrowserProps) {
  const [tree, setTree] = useState<TreeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [loadingPath, setLoadingPath] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  const fetchTree = useCallback(async () => {
    if (!repo || !branch) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/github/tree?repo=${encodeURIComponent(repo)}&branch=${encodeURIComponent(branch)}`
      );
      if (res.ok) {
        const data = await res.json();
        setTree(data);
        setLastFetched(new Date());
      }
    } catch {
      // Silently fail
    } finally {
      setLoading(false);
    }
  }, [repo, branch]);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  const selectedPaths = new Set(selectedFiles.map((f) => f.path));

  const handleSelectFile = async (path: string) => {
    // If already selected, deselect
    if (selectedPaths.has(path)) {
      onDeselectFile(path);
      return;
    }

    // Max 10 files
    if (selectedFiles.length >= 10) return;

    setLoadingPath(path);
    try {
      const res = await fetch(
        `/api/github/file?repo=${encodeURIComponent(repo)}&path=${encodeURIComponent(path)}&branch=${encodeURIComponent(branch)}`
      );
      if (res.ok) {
        const data = await res.json();
        onSelectFile({
          path: data.path,
          content: data.content,
          sha: data.sha,
        });
      }
    } catch {
      // Silently fail
    } finally {
      setLoadingPath(null);
    }
  };

  // Filter tree by search
  const filteredTree = search
    ? tree.filter(
        (item) =>
          item.type === "blob" &&
          item.path.toLowerCase().includes(search.toLowerCase())
      )
    : tree;

  const folderTree = buildFolderTree(filteredTree);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-guardian-border">
        <h2 className="text-sm font-semibold text-guardian-text">
          Your Project Files
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchTree}
            className="text-xs text-guardian-muted hover:text-guardian-accent transition-colors p-1 min-h-[32px] min-w-[32px] flex items-center justify-center"
            aria-label="Refresh file tree"
            title="Refresh"
          >
            🔄
          </button>
          {/* Close button on mobile */}
          <button
            onClick={onClose}
            className="text-guardian-muted hover:text-guardian-text md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-lg"
            aria-label="Close file browser"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Last updated */}
      {lastFetched && (
        <div className="px-3 py-1 text-[10px] text-guardian-muted">
          Last updated: {lastFetched.toLocaleTimeString()}
        </div>
      )}

      {/* Search */}
      <div className="p-3 border-b border-guardian-border">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Find a file..."
          className="w-full bg-guardian-bg border border-guardian-border rounded-lg px-3 py-2 text-sm text-guardian-text placeholder:text-guardian-muted min-h-[40px]"
          aria-label="Search files"
        />
      </div>

      {/* File tree */}
      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="text-center text-guardian-muted text-sm py-8">
            Loading files...
          </div>
        ) : tree.length === 0 ? (
          <div className="text-center text-guardian-muted text-sm py-8 px-4">
            Pick a project from the dropdown so Code Guardian knows what to look
            at.
          </div>
        ) : search ? (
          // Flat search results
          filteredTree.map((item) => (
            <button
              key={item.path}
              onClick={() => handleSelectFile(item.path)}
              className={`w-full text-left px-3 py-2 text-sm rounded flex items-center gap-2 min-h-[36px] transition-colors ${
                selectedPaths.has(item.path)
                  ? "bg-guardian-accent/20 text-guardian-accent"
                  : "text-guardian-text hover:bg-guardian-surface"
              }`}
              aria-label={`Select file ${item.path}`}
            >
              <span className="text-xs">📄</span>
              <span className="truncate">{item.path}</span>
              {selectedPaths.has(item.path) && (
                <span className="text-guardian-accent text-xs ml-auto">✓</span>
              )}
            </button>
          ))
        ) : (
          // Tree view
          Object.entries(folderTree).map(([name, node]) => (
            <FolderNode
              key={name}
              name={name}
              node={node as Record<string, unknown>}
              selectedPaths={selectedPaths}
              onSelect={handleSelectFile}
              loadingPath={loadingPath}
              depth={0}
            />
          ))
        )}
      </div>

      {/* Selected count */}
      <div className="p-3 border-t border-guardian-border text-xs text-guardian-muted">
        {selectedFiles.length}/10 files selected
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div
        className={`hidden md:flex flex-col w-72 border-r border-guardian-border bg-guardian-surface h-full ${
          isOpen ? "" : "md:hidden"
        }`}
      >
        {sidebarContent}
      </div>

      {/* Mobile slide-out drawer */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-guardian-surface z-50 md:hidden flex flex-col shadow-2xl">
            {sidebarContent}
          </div>
        </>
      )}
    </>
  );
}
