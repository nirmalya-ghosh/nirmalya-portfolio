import { createHash, randomBytes } from "node:crypto";
import { authCookie, ownerAuthConfigured, ownerOrigin, signAuthValue } from "@/lib/auth";
import { GOOGLE_OAUTH_COOKIE, GOOGLE_OAUTH_PATH, GOOGLE_OAUTH_LIFETIME } from "@/lib/google-oauth";
import { NextRequest, NextResponse } from "next/server";
import { OWNER_EMAIL } from "@/lib/default-data";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET?.trim() || !ownerAuthConfigured()) {
    return NextResponse.json(
      { error: "Google OAuth is not configured in environment variables." },
      { status: 501 }
    );
  }

  const origin = ownerOrigin();
  if (req.headers.get("host") !== origin.host) {
    return NextResponse.redirect(new URL("/api/auth/google", origin));
  }
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const redirectUri = new URL(GOOGLE_OAUTH_PATH, origin).href;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    login_hint: OWNER_EMAIL,
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });

  const result = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  const cookie = signAuthValue("google-oauth", { state, verifier,
    exp: Date.now() + GOOGLE_OAUTH_LIFETIME * 1000 });
  result.cookies.set(authCookie(GOOGLE_OAUTH_COOKIE, cookie, GOOGLE_OAUTH_LIFETIME, GOOGLE_OAUTH_PATH));
  result.headers.set("Cache-Control", "no-store");
  return result;
}
