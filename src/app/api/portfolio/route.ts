import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession, requireOwnerSession } from "@/lib/auth";
import { fetchGitHubRepos, getAllMergedProjects } from "@/lib/github";
import { getGitHubStats } from "@/lib/github-stats";
import { getLeetCodeStats } from "@/lib/leetcode";
import { readStore, writeStore } from "@/lib/storage";
import { SiteContent } from "@/types/portfolio";

export async function GET() {
  const [store, session] = await Promise.all([readStore(), getOwnerSession()]);
  const isOwner = Boolean(session);

  const username = store.content.contact.githubUsername || "nirmalya-ghosh";
  const repositories = fetchGitHubRepos(username);
  const [projects, leetcode, githubStats] = await Promise.all([
    getAllMergedProjects(isOwner, store, repositories),
    getLeetCodeStats(store.content.contact.leetcodeUsername || "nirmalya2127"),
    getGitHubStats(username, false, repositories),
  ]);

  return NextResponse.json({
    content: store.content,
    certifications: store.certifications,
    projects,
    leetcode,
    githubStats,
    isOwner,
  });
}

export async function PATCH(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  try {
    const patch = (await req.json()) as Partial<SiteContent>;
    const store = await readStore();

    store.content = {
      ...store.content,
      ...patch,
      contact: {
        ...store.content.contact,
        ...(patch.contact || {}),
      },
    };

    await writeStore(store);
    return NextResponse.json({ ok: true, content: store.content });
  } catch {
    return NextResponse.json({ error: "Invalid site content payload." }, { status: 400 });
  }
}
