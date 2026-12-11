import { NextRequest, NextResponse } from "next/server";
import { getRawOwnerSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { readStore } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const session = await getRawOwnerSession();
  const store = await readStore();
  const currentRpId = (req.headers.get("host") || req.nextUrl.host || "localhost").split(":")[0];
  const matchingFingerprints = store.webauthnCredentials.filter(
    (c) => !c.rpID || c.rpID === currentRpId
  );
  const faceCount = store.encryptedFaceTemplates?.length || 0;
  const fingerprintCount = matchingFingerprints.length;
  const hasAnyBiometric = faceCount > 0 || fingerprintCount > 0;

  const pendingStep =
    session?.stage === "pending_face_enroll" ||
    (session?.stage === "pending_face_verify" && !hasAnyBiometric)
      ? "enroll"
      : session?.stage === "pending_face_verify"
        ? "verify"
        : null;

  return NextResponse.json({
    authenticated: session?.stage === "verified",
    pendingStep,
    email: session?.email || null,
    method: session?.method || null,
    hasFaceId: faceCount > 0,
    faceCount,
    hasFingerprint: fingerprintCount > 0,
    fingerprintCount,
    hasWebAuthn: fingerprintCount > 0,
    webauthnCount: fingerprintCount,
    googleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  });
}

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    path: "/",
    maxAge: 0,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    path: "/",
    maxAge: 0,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
