import { NextRequest, NextResponse } from "next/server";
import { getGitHubStats } from "@/lib/github-stats";
import { readStore } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const sync = req.nextUrl.searchParams.get("sync") === "1";
  const store = await readStore();
  const username = store.content.contact.githubUsername || "nirmalya-ghosh";
  const stats = await getGitHubStats(username, sync);
  return NextResponse.json(stats);
}
