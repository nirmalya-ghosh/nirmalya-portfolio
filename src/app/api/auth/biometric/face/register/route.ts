import { NextRequest, NextResponse } from "next/server";
import {
  getRawOwnerSession,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import { encryptFaceDescriptors } from "@/lib/biometric-crypto";
import { OWNER_EMAIL } from "@/lib/default-data";
import { readStore, writeStore } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const session = await getRawOwnerSession();
  if (!session || (session.stage !== "pending_face_enroll" && session.stage !== "verified")) {
    return NextResponse.json(
      { error: "Sign in with Google first before registering Face ID." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      descriptors?: number[][];
      livenessPassed?: boolean;
      label?: string;
      replaceAll?: boolean;
    };

    if (!body.livenessPassed) {
      return NextResponse.json(
        { error: "Liveness check required. Blink or turn your head slightly during scan." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.descriptors) || body.descriptors.length < 2) {
      return NextResponse.json(
        { error: "Please capture at least 2 live face frames for accurate registration." },
        { status: 400 }
      );
    }

    const encrypted = encryptFaceDescriptors(body.descriptors);
    const store = await readStore();

    const newRecord = {
      id: `face-${Date.now()}`,
      label: (body.label || "Primary Face ID").trim(),
      ...encrypted,
      createdAt: new Date().toISOString(),
    };

    if (body.replaceAll) {
      store.encryptedFaceTemplates = [newRecord];
    } else {
      store.encryptedFaceTemplates = [...(store.encryptedFaceTemplates || []), newRecord];
    }

    store.biometricLockout = { failedAttempts: 0 };
    await writeStore(store);

    const verifiedToken = signSessionToken({
      email: OWNER_EMAIL,
      role: "owner",
      stage: "verified",
      method: "google+face",
    });

    const res = NextResponse.json({
      ok: true,
      faceCount: store.encryptedFaceTemplates.length,
    });
    res.cookies.set(getSessionCookieOptions(verifiedToken));
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Face registration failed." },
      { status: 400 }
    );
  }
}
