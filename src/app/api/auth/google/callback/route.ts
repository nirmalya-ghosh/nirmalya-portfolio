import { NextRequest, NextResponse } from "next/server";
import { getSessionCookieOptions, signSessionToken } from "@/lib/auth";
import { OWNER_EMAIL } from "@/lib/default-data";
import { readStore } from "@/lib/storage";

function getOrigin(req: NextRequest): string {
  const host = req.headers.get("host") || req.nextUrl.host || "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "") || "http";
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const oauthErr = req.nextUrl.searchParams.get("error");
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const origin = getOrigin(req);

  if (oauthErr) {
    return NextResponse.redirect(`${origin}/?authError=${encodeURIComponent(oauthErr)}`);
  }

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/?authError=google_unavailable`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errJson = (await tokenRes.json().catch(() => ({}))) as {
        error?: string;
        error_description?: string;
      };
      console.error("[Google OAuth Token Error]", errJson);
      const reason = errJson.error || "google_token_failed";
      return NextResponse.redirect(`${origin}/?authError=${encodeURIComponent(reason)}`);
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(`${origin}/?authError=google_no_token`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(`${origin}/?authError=google_userinfo_failed`);
    }

    const user = (await userRes.json()) as { email?: string; email_verified?: boolean };
    if (!user.email_verified || user.email?.toLowerCase() !== OWNER_EMAIL) {
      return NextResponse.redirect(`${origin}/?authError=unauthorized_email`);
    }

    const store = await readStore();
    const currentRpId = (req.headers.get("host") || req.nextUrl.host || "localhost").split(":")[0];
    const matchingFingerprints = store.webauthnCredentials.filter(
      (c) => !c.rpID || c.rpID === currentRpId
    );
    const hasEnrolledBiometric =
      (store.encryptedFaceTemplates?.length || 0) > 0 || matchingFingerprints.length > 0;
    const stage = hasEnrolledBiometric ? "pending_face_verify" : "pending_face_enroll";

    const sessionToken = signSessionToken({
      email: OWNER_EMAIL,
      role: "owner",
      stage,
      method: "google",
    });

    const stepParam = hasEnrolledBiometric ? "verify" : "enroll";
    const res = NextResponse.redirect(`${origin}/?faceStep=${stepParam}`);
    res.cookies.set(getSessionCookieOptions(sessionToken));
    return res;
  } catch (err) {
    console.error("[Google OAuth Exception]", err);
    return NextResponse.redirect(`${origin}/?authError=google_exception`);
  }
}
