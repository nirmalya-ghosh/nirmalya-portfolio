import { NextRequest, NextResponse } from "next/server";
import { getLeetCodeStats } from "@/lib/leetcode";
import { readStore } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const sync = req.nextUrl.searchParams.get("sync") === "1";
  const store = await readStore();
  const username = store.content.contact.leetcodeUsername || "nirmalya2127";
  const stats = await getLeetCodeStats(username, sync);
  return NextResponse.json(stats);
}
