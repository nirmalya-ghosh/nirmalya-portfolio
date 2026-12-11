import { NextRequest, NextResponse } from "next/server";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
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
  if (!session || (session.stage !== "pending_face_enroll" && session.stage !== "verified")) {
    return NextResponse.json(
      { error: "Sign in with Google first to enroll Face / Biometric Unlock." },
      { status: 401 }
    );
  }

  const store = await readStore();
  const { rpID } = getRpInfo(req);

  const options = await generateRegistrationOptions({
    rpName: "Nirmalya Ghosh Portfolio",
    rpID,
    userName: OWNER_EMAIL,
    userDisplayName: "Nirmalya Ghosh (Owner)",
    attestationType: "none",
    authenticatorSelection: {
      authenticatorAttachment: "platform",
      userVerification: "required",
      residentKey: "preferred",
    },
    excludeCredentials: store.webauthnCredentials
      .filter((c) => !c.rpID || c.rpID === rpID)
      .map((cred) => ({
        id: cred.id,
        transports: cred.transports as AuthenticatorTransport[] | undefined,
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
  if (!session || (session.stage !== "pending_face_enroll" && session.stage !== "verified")) {
    return NextResponse.json(
      { error: "Sign in with Google first to enroll Face / Biometric Unlock." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const store = await readStore();
    const cookieChallenge = req.cookies.get(CHALLENGE_COOKIE)?.value;
    const expectedChallenge = cookieChallenge || store.currentChallenge;

    if (!expectedChallenge) {
      return NextResponse.json({ error: "No active registration challenge. Please try again." }, { status: 400 });
    }

    const { rpID, expectedOrigin } = getRpInfo(req);

    const verification = await verifyRegistrationResponse({
      response: body.credential,
      expectedChallenge,
      expectedOrigin,
      expectedRPID: rpID,
      requireUserVerification: false,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json({ error: "Face / Biometric registration failed." }, { status: 400 });
    }

    const { credential } = verification.registrationInfo;
    store.webauthnCredentials.push({
      id: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      rpID,
      transports: credential.transports,
      deviceLabel: body.deviceLabel || "Face / Biometric Passkey",
      createdAt: new Date().toISOString(),
    });
    store.currentChallenge = undefined;
    await writeStore(store);

    const verifiedToken = signSessionToken({
      email: OWNER_EMAIL,
      role: "owner",
      stage: "verified",
      method: "google+fingerprint",
    });

    const res = NextResponse.json({
      ok: true,
      count: store.webauthnCredentials.length,
    });
    res.cookies.set(getSessionCookieOptions(verifiedToken));
    res.cookies.set(CHALLENGE_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed." },
      { status: 400 }
    );
  }
}
