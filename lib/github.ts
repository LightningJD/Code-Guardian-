import { Octokit } from "@octokit/rest";

// Create authenticated Octokit instance
export function createOctokit(token: string) {
  return new Octokit({ auth: token });
}

// List user's repositories
export async function listRepos(token: string) {
  const octokit = createOctokit(token);
  const { data } = await octokit.repos.listForAuthenticatedUser({
    sort: "updated",
    per_page: 50,
    type: "owner",
  });

  return data.map((repo) => ({
    name: repo.name,
    full_name: repo.full_name,
    default_branch: repo.default_branch || "main",
    private: repo.private,
  }));
}

// List branches for a repo
export async function listBranches(
  token: string,
  owner: string,
  repo: string
) {
  const octokit = createOctokit(token);
  const { data } = await octokit.repos.listBranches({
    owner,
    repo,
    per_page: 50,
  });
  return data.map((b) => b.name);
}

// Get full file tree
export async function getFileTree(
  token: string,
  owner: string,
  repo: string,
  branch: string
) {
  const octokit = createOctokit(token);
  const { data } = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: branch,
    recursive: "1",
  });

  // Filter out non-code files and common junk
  const excluded = [
    "node_modules/",
    ".git/",
    "dist/",
    "build/",
    ".next/",
    ".vercel/",
    "coverage/",
    "__pycache__/",
    ".DS_Store",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
  ];

  const codeExtensions = [
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".css",
    ".scss",
    ".json",
    ".md",
    ".html",
    ".py",
    ".go",
    ".rs",
    ".java",
    ".rb",
    ".php",
    ".vue",
    ".svelte",
    ".yaml",
    ".yml",
    ".toml",
    ".env.example",
    ".gitignore",
    ".sql",
  ];

  return (data.tree || []).filter((item) => {
    if (!item.path) return false;
    if (excluded.some((e) => item.path!.startsWith(e))) return false;
    if (item.type === "tree") return true;
    return codeExtensions.some((ext) => item.path!.endsWith(ext));
  });
}

// Get single file content
export async function getFileContent(
  token: string,
  owner: string,
  repo: string,
  path: string,
  branch: string
) {
  const octokit = createOctokit(token);
  const { data } = await octokit.repos.getContent({
    owner,
    repo,
    path,
    ref: branch,
  });

  if ("content" in data && data.type === "file") {
    const content = Buffer.from(data.content, "base64").toString("utf-8");
    return {
      path: data.path,
      content,
      sha: data.sha,
    };
  }

  throw new Error("Not a file");
}

// Search code in repo
export async function searchCode(
  token: string,
  owner: string,
  repo: string,
  query: string
) {
  const octokit = createOctokit(token);
  try {
    const { data } = await octokit.search.code({
      q: `${query} repo:${owner}/${repo}`,
      per_page: 5,
    });

    return data.items.map((item) => ({
      path: item.path,
      snippet: item.text_matches
        ? item.text_matches.map((m) => m.fragment).join("...")
        : "",
    }));
  } catch {
    // GitHub code search can fail for various reasons (rate limit, empty repos)
    return [];
  }
}

// Create atomic multi-file commit
export async function createCommit(
  token: string,
  owner: string,
  repo: string,
  branch: string,
  message: string,
  changes: { path: string; content: string; sha: string }[]
) {
  const octokit = createOctokit(token);

  // 1. Get the current commit SHA for the branch
  const { data: refData } = await octokit.git.getRef({
    owner,
    repo,
    ref: `heads/${branch}`,
  });
  const currentCommitSha = refData.object.sha;

  // 2. Get the tree SHA of the current commit
  const { data: commitData } = await octokit.git.getCommit({
    owner,
    repo,
    commit_sha: currentCommitSha,
  });
  const baseTreeSha = commitData.tree.sha;

  // 3. Create blobs for each changed file
  const treeItems = await Promise.all(
    changes.map(async (change) => {
      const { data: blob } = await octokit.git.createBlob({
        owner,
        repo,
        content: Buffer.from(change.content).toString("base64"),
        encoding: "base64",
      });
      return {
        path: change.path,
        mode: "100644" as const,
        type: "blob" as const,
        sha: blob.sha,
      };
    })
  );

  // 4. Create new tree
  const { data: newTree } = await octokit.git.createTree({
    owner,
    repo,
    base_tree: baseTreeSha,
    tree: treeItems,
  });

  // 5. Create new commit
  const { data: newCommit } = await octokit.git.createCommit({
    owner,
    repo,
    message,
    tree: newTree.sha,
    parents: [currentCommitSha],
  });

  // 6. Update the branch reference
  await octokit.git.updateRef({
    owner,
    repo,
    ref: `heads/${branch}`,
    sha: newCommit.sha,
  });

  return {
    sha: newCommit.sha,
    url: newCommit.html_url,
    commitUrl: `https://github.com/${owner}/${repo}/commit/${newCommit.sha}`,
  };
}
