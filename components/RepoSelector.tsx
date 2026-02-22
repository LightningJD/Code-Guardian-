"use client";

import { useState, useEffect } from "react";
import { RepoInfo } from "@/lib/types";

interface RepoSelectorProps {
  selectedRepo: string;
  selectedBranch: string;
  onRepoChange: (repo: string, defaultBranch: string) => void;
  onBranchChange: (branch: string) => void;
}

export default function RepoSelector({
  selectedRepo,
  selectedBranch,
  onRepoChange,
  onBranchChange,
}: RepoSelectorProps) {
  const [repos, setRepos] = useState<RepoInfo[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [loadingBranches, setLoadingBranches] = useState(false);

  // Load repos on mount
  useEffect(() => {
    async function fetchRepos() {
      try {
        const res = await fetch("/api/github/repos");
        if (res.ok) {
          const data = await res.json();
          setRepos(data);
        }
      } catch {
        // Silently fail - user will see empty dropdown
      } finally {
        setLoadingRepos(false);
      }
    }
    fetchRepos();
  }, []);

  // Load branches when repo changes
  useEffect(() => {
    if (!selectedRepo) return;

    async function fetchBranches() {
      setLoadingBranches(true);
      try {
        const res = await fetch(
          `/api/github/branches?repo=${encodeURIComponent(selectedRepo)}`
        );
        if (res.ok) {
          const data = await res.json();
          setBranches(data);
        }
      } catch {
        // Silently fail
      } finally {
        setLoadingBranches(false);
      }
    }
    fetchBranches();
  }, [selectedRepo]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Repo selector */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="repo-select"
          className="text-xs text-guardian-muted"
        >
          Which project?
        </label>
        <select
          id="repo-select"
          value={selectedRepo}
          onChange={(e) => {
            const repoName = e.target.value;
            const repo = repos.find((r) => r.full_name === repoName);
            onRepoChange(repoName, repo?.default_branch || "main");
          }}
          className="bg-guardian-surface border border-guardian-border rounded-lg px-3 py-2 text-sm text-guardian-text min-h-[44px] min-w-[180px]"
          aria-label="Select a project"
        >
          <option value="">
            {loadingRepos ? "Loading..." : "Pick a project"}
          </option>
          {repos.map((repo) => (
            <option key={repo.full_name} value={repo.full_name}>
              {repo.name} {repo.private ? "🔒" : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Branch selector */}
      {selectedRepo && (
        <div className="flex flex-col gap-1">
          <label
            htmlFor="branch-select"
            className="text-xs text-guardian-muted"
          >
            Which version?
          </label>
          <select
            id="branch-select"
            value={selectedBranch}
            onChange={(e) => onBranchChange(e.target.value)}
            className="bg-guardian-surface border border-guardian-border rounded-lg px-3 py-2 text-sm text-guardian-text min-h-[44px] min-w-[120px]"
            aria-label="Select a version (branch)"
          >
            {loadingBranches ? (
              <option>Loading...</option>
            ) : (
              branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))
            )}
          </select>
          <span className="text-[10px] text-guardian-muted">
            Most people use &quot;main&quot;
          </span>
        </div>
      )}
    </div>
  );
}
