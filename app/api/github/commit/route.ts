import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { createCommit } from "@/lib/github";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession() as Record<string, unknown> | null;
    if (!session?.accessToken) {
      return NextResponse.json(
        { error: "Not connected to GitHub" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { repo, branch, message, changes } = body;

    if (!repo || !branch || !message || !changes?.length) {
      return NextResponse.json(
        { error: "Missing required fields for saving changes" },
        { status: 400 }
      );
    }

    // Validate each change has required fields
    for (const change of changes) {
      if (!change.path || !change.content || !change.sha) {
        return NextResponse.json(
          { error: "Each file change needs a path, content, and version info" },
          { status: 400 }
        );
      }
    }

    const [owner, repoName] = repo.split("/");
    const result = await createCommit(
      session.accessToken as string,
      owner,
      repoName,
      branch,
      message,
      changes
    );

    return NextResponse.json({
      success: true,
      sha: result.sha,
      url: result.commitUrl,
      message: "Changes saved to GitHub!",
    });
  } catch (error) {
    console.error("Failed to commit:", error);

    const errMsg =
      error instanceof Error ? error.message : "Unknown error";

    if (errMsg.includes("409") || errMsg.includes("conflict")) {
      return NextResponse.json(
        {
          error:
            "This file was changed on GitHub since you opened it. Refresh to get the latest version, then try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Could not save your changes to GitHub. Try refreshing and applying again.",
      },
      { status: 500 }
    );
  }
}
