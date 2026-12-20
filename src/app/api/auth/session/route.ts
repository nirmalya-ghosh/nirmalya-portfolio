import { eligibility } from "@/lib/eligibility";
import { NextResponse } from "next/server";
import { authCookie, getRawOwnerSession, ownerAuthConfigured, SESSION_COOKIE_NAME } from "@/lib/auth";
import { isOwnerDeviceExcluded } from "@/lib/owner-device";

export async function GET(req: Request) {
  const session = await getRawOwnerSession();
  const ownerDeviceExcluded = session?.stage === "verified" ? true : await isOwnerDeviceExcluded();
  const pendingStep =
    session?.stage === "pending_passkey_enroll"
      ? "enroll"
      : session?.stage === "pending_passkey_verify"
        ? "verify"
        : null;

  return NextResponse.json(
    {
      eligibility: await eligibility(req, Promise.resolve(session)),
      authenticated: session?.stage === "verified",
      pendingStep,
      email: session?.email || null,
      method: session?.stage === "verified" ? "google+webauthn" : session ? "google" : null,
      googleConfigured: Boolean(
        ownerAuthConfigured() && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      ),
      ownerDeviceExcluded,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(authCookie(SESSION_COOKIE_NAME, "", 0));
  return res;
}

export const POST = DELETE;
