import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession, requireOwnerSession } from "@/lib/auth";
import { getAllMergedProjects } from "@/lib/github";
import { readStore, writeStore } from "@/lib/storage";
import { ProjectItem } from "@/types/portfolio";

export async function GET() {
  const session = await getOwnerSession();
  const projects = await getAllMergedProjects(Boolean(session));
  return NextResponse.json({ projects, count: projects.length });
}

export async function POST(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<ProjectItem>;
    if (!body.title?.trim()) {
      return NextResponse.json({ error: "Project title is required." }, { status: 400 });
    }

    const store = await readStore();
    const slug = (body.slug || body.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const newProject: ProjectItem = {
      id: `custom-${Date.now()}`,
      slug: slug || `project-${Date.now()}`,
      title: body.title.trim(),
      tagline: body.tagline?.trim() || "Custom engineered build",
      description: body.description?.trim() || "Detailed engineering project.",
      architecture: body.architecture?.trim(),
      category: body.category || "AI/ML",
      techStack: Array.isArray(body.techStack) ? body.techStack : ["TypeScript"],
      githubUrl: body.githubUrl?.trim() || `https://github.com/${store.content.contact.githubUsername}`,
      liveUrl: body.liveUrl?.trim() || undefined,
      bannerImage: body.bannerImage?.trim() || undefined,
      featured: Boolean(body.featured),
      hidden: false,
      source: "custom",
      metrics: body.metrics,
      updatedAt: new Date().toISOString(),
    };

    store.customProjects.unshift(newProject);
    await writeStore(store);

    return NextResponse.json({ ok: true, project: newProject });
  } catch {
    return NextResponse.json({ error: "Invalid project payload." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<ProjectItem> & { id: string };
    if (!body.id) {
      return NextResponse.json({ error: "Project id is required." }, { status: 400 });
    }

    const store = await readStore();
    const customIdx = store.customProjects.findIndex((p) => p.id === body.id);

    if (customIdx !== -1) {
      store.customProjects[customIdx] = {
        ...store.customProjects[customIdx],
        ...body,
        updatedAt: new Date().toISOString(),
      };
    } else {
      // GitHub project override
      store.githubOverrides[body.id] = {
        ...(store.githubOverrides[body.id] || {}),
        ...body,
      };
    }

    await writeStore(store);
    const projects = await getAllMergedProjects(true);
    return NextResponse.json({ ok: true, projects });
  } catch {
    return NextResponse.json({ error: "Failed to update project." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Project id is required." }, { status: 400 });
  }

  const store = await readStore();
  const customIdx = store.customProjects.findIndex((p) => p.id === id);

  if (customIdx !== -1) {
    store.customProjects.splice(customIdx, 1);
  } else {
    // Hide GitHub repository from public view
    store.githubOverrides[id] = {
      ...(store.githubOverrides[id] || {}),
      hidden: true,
    };
  }

  await writeStore(store);
  const projects = await getAllMergedProjects(true);
  return NextResponse.json({ ok: true, projects });
}
