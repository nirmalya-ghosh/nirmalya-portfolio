import { NextRequest, NextResponse } from "next/server";
import {
  getRawOwnerSession,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import { matchLiveFace } from "@/lib/biometric-crypto";
import { OWNER_EMAIL } from "@/lib/default-data";
import { readStore, writeStore } from "@/lib/storage";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

export async function POST(req: NextRequest) {
  const session = await getRawOwnerSession();
  if (!session || (session.stage !== "pending_face_verify" && session.stage !== "verified")) {
    return NextResponse.json(
      { error: "Sign in with Google first before Face Verification." },
      { status: 401 }
    );
  }

  const store = await readStore();
  const lockout = store.biometricLockout || { failedAttempts: 0 };

  if (lockout.lockedUntil && lockout.lockedUntil > Date.now()) {
    const secs = Math.ceil((lockout.lockedUntil - Date.now()) / 1000);
    return NextResponse.json(
      { error: `Too many failed biometric attempts. Locked for ${secs}s.` },
      { status: 429 }
    );
  }

  const templates = store.encryptedFaceTemplates || [];
  if (templates.length === 0) {
    return NextResponse.json(
      { error: "No Face ID registered yet. Complete Face Registration first." },
      { status: 404 }
    );
  }

  try {
    const body = (await req.json()) as {
      descriptor?: number[];
      livenessPassed?: boolean;
    };

    if (!body.livenessPassed) {
      return NextResponse.json(
        { error: "Liveness verification failed. Blink or move slightly in front of the camera." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.descriptor)) {
      return NextResponse.json({ error: "Missing live facial descriptor." }, { status: 400 });
    }

    const result = matchLiveFace(body.descriptor, templates);
    if (!result.matched) {
      const nextFails = (lockout.failedAttempts || 0) + 1;
      store.biometricLockout = {
        failedAttempts: nextFails,
        lockedUntil: nextFails >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : undefined,
      };
      await writeStore(store);

      return NextResponse.json(
        {
          error: `Face mismatch (distance ${result.bestDistance} > 0.48). Access denied.`,
          distance: result.bestDistance,
          attemptsRemaining: Math.max(0, MAX_FAILED_ATTEMPTS - nextFails),
        },
        { status: 401 }
      );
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
      distance: result.bestDistance,
      matchedLabel: result.matchedLabel,
    });
    res.cookies.set(getSessionCookieOptions(verifiedToken));
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Face verification failed." },
      { status: 400 }
    );
  }
}
