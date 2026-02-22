import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { listBranches } from "@/lib/github";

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
    if (!repo || !repo.includes("/")) {
      return NextResponse.json(
        { error: "Pick a project first" },
        { status: 400 }
      );
    }

    const [owner, repoName] = repo.split("/");
    const branches = await listBranches(session.accessToken as string, owner, repoName);
    return NextResponse.json(branches);
  } catch (error) {
    console.error("Failed to list branches:", error);
    return NextResponse.json(
      { error: "Could not load versions. Try again." },
      { status: 500 }
    );
  }
}
