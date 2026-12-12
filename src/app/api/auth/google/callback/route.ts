import { NextRequest, NextResponse } from "next/server";
import { authCookie, ownerOrigin, ownerSessionCookie, readAuthValue } from "@/lib/auth";
import { OWNER_EMAIL } from "@/lib/default-data";
import { readAuthenticationStore } from "@/lib/storage";

import { GOOGLE_OAUTH_COOKIE, GOOGLE_OAUTH_PATH } from "@/lib/google-oauth";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const oauthErr = req.nextUrl.searchParams.get("error");
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const origin = ownerOrigin();
  const result = (path: string) => {
    const res = NextResponse.redirect(new URL(path, origin));
    res.cookies.set(authCookie(GOOGLE_OAUTH_COOKIE, "", 0, GOOGLE_OAUTH_PATH));
    res.headers.set("Cache-Control", "no-store");
    return res;
  };
  const flow = readAuthValue<{ state: string; verifier: string; exp: number }>(
    "google-oauth", req.cookies.get(GOOGLE_OAUTH_COOKIE)?.value,
  );
  if (req.headers.get("host") !== origin.host || !flow ||
    flow.state !== req.nextUrl.searchParams.get("state")) {
    return result("/?authError=invalid_oauth_state");
  }

  if (oauthErr) {
    return result(`/?authError=${encodeURIComponent(oauthErr)}`);
  }

  if (!code || !clientId || !clientSecret) {
    return result(`/?authError=google_unavailable`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: new URL(GOOGLE_OAUTH_PATH, origin).href,
        code_verifier: flow.verifier,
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
      return result(`/?authError=${encodeURIComponent(reason)}`);
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return result(`/?authError=google_no_token`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userRes.ok) {
      return result(`/?authError=google_userinfo_failed`);
    }

    const user = (await userRes.json()) as { email?: string; email_verified?: boolean };
    if (!user.email_verified || user.email?.toLowerCase() !== OWNER_EMAIL) {
      return result(`/?authError=unauthorized_email`);
    }

    const store = await readAuthenticationStore();
    const enrolled = store.webauthnCredentials.some((credential) =>
      !credential.rpID || credential.rpID === origin.hostname
    );
    const res = result(`/?passkeyStep=${enrolled ? "verify" : "enroll"}`);
    res.cookies.set(ownerSessionCookie(enrolled ? "pending_passkey_verify" : "pending_passkey_enroll"));
    return res;
  } catch (err) {
    console.error("[Google OAuth Exception]", err);
    return result(`/?authError=google_exception`);
  }
}
