import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { readStore, writeStore } from "@/lib/storage";
import { CertificationAchievement } from "@/types/portfolio";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ certifications: store.certifications });
}

export async function POST(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<CertificationAchievement>;
    if (!body.title?.trim() || !body.issuer?.trim()) {
      return NextResponse.json({ error: "Title and issuer are required." }, { status: 400 });
    }

    const store = await readStore();
    const item: CertificationAchievement = {
      id: `cert-${Date.now()}`,
      title: body.title.trim(),
      issuer: body.issuer.trim(),
      date: body.date?.trim() || "2026",
      type: body.type || "Certification",
      summary: body.summary?.trim() || "",
      imageUrl: body.imageUrl?.trim() || undefined,
      pdfUrl: body.pdfUrl?.trim() || undefined,
      linkedinPostUrl: body.linkedinPostUrl?.trim() || undefined,
      credentialUrl: body.credentialUrl?.trim() || undefined,
      skills: Array.isArray(body.skills) ? body.skills : [],
      featured: Boolean(body.featured),
    };

    store.certifications.unshift(item);
    await writeStore(store);

    return NextResponse.json({ ok: true, certification: item, certifications: store.certifications });
  } catch {
    return NextResponse.json({ error: "Invalid certification payload." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<CertificationAchievement> & { id: string };
    if (!body.id) {
      return NextResponse.json({ error: "Certification id is required." }, { status: 400 });
    }

    const store = await readStore();
    const idx = store.certifications.findIndex((c) => c.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Certification not found." }, { status: 404 });
    }

    store.certifications[idx] = { ...store.certifications[idx], ...body };
    await writeStore(store);

    return NextResponse.json({ ok: true, certifications: store.certifications });
  } catch {
    return NextResponse.json({ error: "Failed to update certification." }, { status: 400 });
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
    return NextResponse.json({ error: "Certification id is required." }, { status: 400 });
  }

  const store = await readStore();
  store.certifications = store.certifications.filter((c) => c.id !== id);
  await writeStore(store);

  return NextResponse.json({ ok: true, certifications: store.certifications });
}
