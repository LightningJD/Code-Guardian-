import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getFileTree } from "@/lib/github";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession() as Record<string, unknown> | null;
    if (!session?.accessToken) {
      return NextResponse.json(
        { error: "Not connected to GitHub" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const repo = searchParams.get("repo");
    const branch = searchParams.get("branch") || "main";

    if (!repo || !repo.includes("/")) {
      return NextResponse.json(
        { error: "Pick a project first" },
        { status: 400 }
      );
    }

    const [owner, repoName] = repo.split("/");
    const tree = await getFileTree(session.accessToken as string, owner, repoName, branch);
    return NextResponse.json(tree);
  } catch (error) {
    console.error("Failed to get file tree:", error);
    return NextResponse.json(
      { error: "Could not load project files. Try again." },
      { status: 500 }
    );
  }
}
