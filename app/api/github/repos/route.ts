import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { listRepos } from "@/lib/github";

export async function GET() {
  try {
    const session = await getServerSession() as Record<string, unknown> | null;
    if (!session?.accessToken) {
      return NextResponse.json(
        { error: "Not connected to GitHub" },
        { status: 401 }
      );
    }

    const repos = await listRepos(session.accessToken as string);
    return NextResponse.json(repos);
  } catch (error) {
    console.error("Failed to list repos:", error);
    return NextResponse.json(
      { error: "Could not load your projects. Try reconnecting GitHub." },
      { status: 500 }
    );
  }
}
