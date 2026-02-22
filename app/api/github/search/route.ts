import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { searchCode } from "@/lib/github";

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
    const query = searchParams.get("q");

    if (!repo || !repo.includes("/") || !query) {
      return NextResponse.json(
        { error: "Missing project or search terms" },
        { status: 400 }
      );
    }

    const [owner, repoName] = repo.split("/");
    const results = await searchCode(
      session.accessToken as string,
      owner,
      repoName,
      query
    );

    return NextResponse.json(results);
  } catch (error) {
    console.error("Failed to search code:", error);
    return NextResponse.json(
      { error: "Search didn't work. Try again." },
      { status: 500 }
    );
  }
}
