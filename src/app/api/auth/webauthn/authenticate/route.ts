import { NextRequest, NextResponse } from "next/server";
import { generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";
import { getRawOwnerSession, ownerSessionCookie } from "@/lib/auth";
import {
  buildOwnerDeviceCookie,
  OWNER_DEVICE_COOKIE,
  readOwnerDeviceToken,
  registerOwnerDevice,
} from "@/lib/owner-device";
import {
  clearPasskeyChallenge, consumePasskeyChallenge, getPasskeyOptions, sendPasskeyChallenge,
} from "@/lib/passkey-challenge";
import { readAuthenticationStore, updatePortfolioStore } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const session = await getRawOwnerSession();
  const rp = getPasskeyOptions(req);
  if (!rp || session?.stage !== "pending_passkey_verify") {
    return NextResponse.json({ error: "Sign in with Google before using your passkey." }, { status: 401 });
  }

  try {
    const store = await readAuthenticationStore();
    const credentials = store.webauthnCredentials.filter((c) => !c.rpID || c.rpID === rp.rpID);
    if (!credentials.length) {
      return NextResponse.json({ error: "No passkey is registered for this site." }, { status: 404 });
    }
    const options = await generateAuthenticationOptions({
      rpID: rp.rpID,
      userVerification: "required",
      allowCredentials: credentials.map(({ id, transports }) => ({ id, transports })),
    });
    return sendPasskeyChallenge(options, "authenticate", session);
  } catch {
    return NextResponse.json({ error: "Passkey service unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getRawOwnerSession();
  const rp = getPasskeyOptions(req);
  if (!rp || req.headers.get("origin") !== rp.expectedOrigin || session?.stage !== "pending_passkey_verify") {
    return NextResponse.json({ error: "Sign in with Google before using your passkey." }, { status: 401 });
  }

  try {
    const { credential } = await req.json();
    const expectedChallenge = await consumePasskeyChallenge(req, "authenticate", session);
    if (!expectedChallenge) {
      return NextResponse.json({ error: "Start a new passkey verification." }, { status: 400 });
    }
    const store = await readAuthenticationStore();
    const saved = store.webauthnCredentials.find((c) =>
      c.id === credential?.id && (!c.rpID || c.rpID === rp.rpID)
    );
    if (!saved) {
      return NextResponse.json({ error: "Passkey not recognized." }, { status: 401 });
    }

    const verification = await verifyAuthenticationResponse({
      response: credential, expectedChallenge, expectedOrigin: rp.expectedOrigin, expectedRPID: rp.rpID,
      credential: {
        id: saved.id, publicKey: new Uint8Array(Buffer.from(saved.publicKey, "base64url")),
        counter: saved.counter, transports: saved.transports,
      },
      requireUserVerification: true,
    });
    if (!verification.verified) {
      return NextResponse.json({ error: "Passkey verification failed." }, { status: 401 });
    }

    await updatePortfolioStore((current) => {
      const record = current.webauthnCredentials.find((c) => c.id === saved.id);
      if (!record || record.counter !== saved.counter || record.publicKey !== saved.publicKey) {
        throw new Error("Passkey changed");
      }
      record.counter = verification.authenticationInfo.newCounter;
    });
    const existingDevice = readOwnerDeviceToken(req.cookies.get(OWNER_DEVICE_COOKIE)?.value);
    const ownerDevice = await registerOwnerDevice({
      existingDeviceId: existingDevice?.deviceId,
      ua: req.headers.get("user-agent") || "",
      ip: req.headers.get("x-vercel-forwarded-for") || "",
    });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ownerSessionCookie("verified"));
    res.cookies.set(buildOwnerDeviceCookie(ownerDevice.id));
    clearPasskeyChallenge(res, "authenticate");
    return res;
  } catch {
    return NextResponse.json({ error: "Passkey verification failed. Please try again." }, { status: 400 });
  }
}
