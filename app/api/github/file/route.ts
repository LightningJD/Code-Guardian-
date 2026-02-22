import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getFileContent } from "@/lib/github";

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
    const path = searchParams.get("path");
    const branch = searchParams.get("branch") || "main";

    if (!repo || !repo.includes("/") || !path) {
      return NextResponse.json(
        { error: "Missing project or file path" },
        { status: 400 }
      );
    }

    const [owner, repoName] = repo.split("/");
    const file = await getFileContent(
      session.accessToken as string,
      owner,
      repoName,
      path,
      branch
    );

    // Warn if file is very large
    const lines = file.content.split("\n").length;
    const truncated = lines > 500;
    const content = truncated
      ? file.content.split("\n").slice(0, 500).join("\n") +
        "\n\n// ... file truncated at 500 lines ..."
      : file.content;

    return NextResponse.json({
      path: file.path,
      content,
      sha: file.sha,
      truncated,
      totalLines: lines,
    });
  } catch (error) {
    console.error("Failed to get file:", error);
    return NextResponse.json(
      { error: "Could not read that file. It might be too large or not exist." },
      { status: 500 }
    );
  }
}
