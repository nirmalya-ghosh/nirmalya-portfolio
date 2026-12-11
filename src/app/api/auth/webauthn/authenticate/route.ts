import { NextRequest, NextResponse } from "next/server";
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import {
  getRawOwnerSession,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import { OWNER_EMAIL } from "@/lib/default-data";
import { readStore, writeStore } from "@/lib/storage";

const CHALLENGE_COOKIE = "ng_webauthn_challenge";

function getRpInfo(req: NextRequest) {
  const host = req.headers.get("host") || req.nextUrl.host || "localhost:3000";
  const hostname = host.split(":")[0];
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "") || "http";
  return {
    rpID: hostname,
    expectedOrigin: `${proto}://${host}`,
  };
}

export async function GET(req: NextRequest) {
  const session = await getRawOwnerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Sign in with Google first before Face Verification." },
      { status: 401 }
    );
  }

  const store = await readStore();
  const { rpID } = getRpInfo(req);
  const matchingCreds = store.webauthnCredentials.filter((c) => !c.rpID || c.rpID === rpID);
  if (matchingCreds.length === 0) {
    return NextResponse.json(
      { error: "No Face / Biometric Passkey registered for this domain yet. Please complete Face Registration first." },
      { status: 404 }
    );
  }

  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "required",
    allowCredentials: matchingCreds.map((cred) => ({
      id: cred.id,
      transports: ["internal"] as AuthenticatorTransport[],
    })),
  });

  store.currentChallenge = options.challenge;
  await writeStore(store);

  const res = NextResponse.json(options);
  res.cookies.set(CHALLENGE_COOKIE, options.challenge, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
  return res;
}

export async function POST(req: NextRequest) {
  const session = await getRawOwnerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Sign in with Google first before Face Verification." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const store = await readStore();
    const cookieChallenge = req.cookies.get(CHALLENGE_COOKIE)?.value;
    const expectedChallenge = cookieChallenge || store.currentChallenge;

    if (!expectedChallenge) {
      return NextResponse.json({ error: "No active authentication challenge. Please try again." }, { status: 400 });
    }

    const credId = body?.credential?.id as string | undefined;
    const savedCred = store.webauthnCredentials.find((c) => c.id === credId);
    if (!savedCred) {
      return NextResponse.json({ error: "Unrecognized biometric credential." }, { status: 401 });
    }

    const { rpID, expectedOrigin } = getRpInfo(req);

    const verification = await verifyAuthenticationResponse({
      response: body.credential,
      expectedChallenge,
      expectedOrigin,
      expectedRPID: rpID,
      credential: {
        id: savedCred.id,
        publicKey: new Uint8Array(Buffer.from(savedCred.publicKey, "base64url")),
        counter: savedCred.counter,
        transports: savedCred.transports as AuthenticatorTransport[] | undefined,
      },
      requireUserVerification: false,
    });

    if (!verification.verified) {
      return NextResponse.json({ error: "Face / Biometric verification failed." }, { status: 401 });
    }

    savedCred.counter = verification.authenticationInfo.newCounter;
    store.currentChallenge = undefined;
    await writeStore(store);

    const token = signSessionToken({
      email: OWNER_EMAIL,
      role: "owner",
      stage: "verified",
      method: "google+fingerprint",
    });

    const res = NextResponse.json({ ok: true, email: OWNER_EMAIL, method: "google+fingerprint" });
    res.cookies.set(getSessionCookieOptions(token));
    res.cookies.set(CHALLENGE_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed." },
      { status: 400 }
    );
  }
}
