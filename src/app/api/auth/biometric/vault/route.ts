import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession, ownerOrigin } from "@/lib/auth";
import { readAuthenticationStore, updatePortfolioStore } from "@/lib/storage";

export async function GET() {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner MFA verification required." }, { status: 401 });
  }

  const store = await readAuthenticationStore();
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

  const origin = ownerOrigin();
  if (req.headers.get("origin") !== origin.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const faceId = req.nextUrl.searchParams.get("faceId");
  const fingerprintId = req.nextUrl.searchParams.get("fingerprintId");
  if (Boolean(faceId) === Boolean(fingerprintId)) {
    return NextResponse.json({ error: "Select a single vault entry." }, { status: 400 });
  }

  try {
    await updatePortfolioStore((store) => {
      if (faceId) {
        store.encryptedFaceTemplates = (store.encryptedFaceTemplates ?? []).filter((face) => face.id !== faceId);
      }
      if (fingerprintId) {
        const remaining = store.webauthnCredentials.filter((passkey) => passkey.id !== fingerprintId);
        if (!remaining.some((passkey) => !passkey.rpID || passkey.rpID === origin.hostname)) {
          throw new LastPasskeyError();
        }
        store.webauthnCredentials = remaining;
      }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof LastPasskeyError) {
      return NextResponse.json({ error: "Add another passkey before removing your last one." }, { status: 409 });
    }
    return NextResponse.json({ error: "The vault is temporarily unavailable." }, { status: 503 });
  }
}

class LastPasskeyError extends Error {}
