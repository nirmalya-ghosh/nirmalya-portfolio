import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { readStore, writeStore } from "@/lib/storage";

export async function GET() {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner MFA verification required." }, { status: 401 });
  }

  const store = await readStore();
  return NextResponse.json({
    faceTemplates: (store.encryptedFaceTemplates || []).map((f) => ({
      id: f.id,
      label: f.label,
      sampleCount: f.sampleCount,
      createdAt: f.createdAt,
      encrypted: "AES-256-GCM + SHA-256",
    })),
    fingerprints: store.webauthnCredentials.map((fp) => ({
      id: fp.id,
      deviceLabel: fp.deviceLabel,
      rpID: fp.rpID || "default",
      createdAt: fp.createdAt,
    })),
  });
}

export async function DELETE(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner MFA verification required." }, { status: 401 });
  }

  const faceId = req.nextUrl.searchParams.get("faceId");
  const fingerprintId = req.nextUrl.searchParams.get("fingerprintId");

  const store = await readStore();
  if (faceId) {
    store.encryptedFaceTemplates = (store.encryptedFaceTemplates || []).filter(
      (f) => f.id !== faceId
    );
  }
  if (fingerprintId) {
    store.webauthnCredentials = store.webauthnCredentials.filter((fp) => fp.id !== fingerprintId);
  }

  await writeStore(store);
  return NextResponse.json({
    ok: true,
    faceCount: (store.encryptedFaceTemplates || []).length,
    fingerprintCount: store.webauthnCredentials.length,
  });
}
