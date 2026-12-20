import { NextRequest, NextResponse } from "next/server";
import { generateRegistrationOptions, verifyRegistrationResponse } from "@simplewebauthn/server";
import { getRawOwnerSession, ownerSessionCookie } from "@/lib/auth";
import {
  buildOwnerDeviceCookie,
  OWNER_DEVICE_COOKIE,
  readOwnerDeviceToken,
  registerOwnerDevice,
} from "@/lib/owner-device";
import { OWNER_EMAIL } from "@/lib/default-data";
import {
  clearPasskeyChallenge, consumePasskeyChallenge, getPasskeyOptions, sendPasskeyChallenge,
} from "@/lib/passkey-challenge";
import { readAuthenticationStore, updatePortfolioStore } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const session = await getRawOwnerSession();
  const rp = getPasskeyOptions(req);
  if (!rp || (session?.stage !== "pending_passkey_enroll" && session?.stage !== "verified")) {
    return NextResponse.json({ error: "An owner session is required to add a passkey." }, { status: 401 });
  }

  try {
    const store = await readAuthenticationStore();
    const credentials = store.webauthnCredentials.filter((c) => !c.rpID || c.rpID === rp.rpID);
    if (session.stage === "pending_passkey_enroll" && credentials.length) {
      return NextResponse.json({ error: "Sign in again using your existing passkey." }, { status: 409 });
    }
    const options = await generateRegistrationOptions({
      rpName: "Nirmalya Ghosh Portfolio",
      rpID: rp.rpID,
      userName: OWNER_EMAIL,
      userDisplayName: "Nirmalya Ghosh (Owner)",
      attestationType: "none",
      authenticatorSelection: { userVerification: "required", residentKey: "preferred" },
      excludeCredentials: credentials.map(({ id, transports }) => ({ id, transports })),
    });
    return sendPasskeyChallenge(options, "register", session);
  } catch {
    return NextResponse.json({ error: "Passkey service unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getRawOwnerSession();
  const rp = getPasskeyOptions(req);
  if (!rp || req.headers.get("origin") !== rp.expectedOrigin ||
    (session?.stage !== "pending_passkey_enroll" && session?.stage !== "verified")) {
    return NextResponse.json({ error: "An owner session is required to add a passkey." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const expectedChallenge = await consumePasskeyChallenge(req, "register", session);
    if (!expectedChallenge) {
      return NextResponse.json({ error: "Start a new passkey registration." }, { status: 400 });
    }
    const verification = await verifyRegistrationResponse({
      response: body.credential, expectedChallenge, expectedOrigin: rp.expectedOrigin, expectedRPID: rp.rpID,
      requireUserVerification: true,
    });
    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json({ error: "Passkey registration failed." }, { status: 400 });
    }
    const { credential } = verification.registrationInfo;
    await updatePortfolioStore((store) => {
      if (store.webauthnCredentials.some((c) => c.id === credential.id ||
        (session.stage === "pending_passkey_enroll" && (!c.rpID || c.rpID === rp.rpID)))) {
        throw new Error("A passkey is already registered");
      }
      store.webauthnCredentials.push({
        id: credential.id, publicKey: Buffer.from(credential.publicKey).toString("base64url"),
        counter: credential.counter, rpID: rp.rpID, transports: credential.transports,
        deviceLabel: typeof body.deviceLabel === "string" ? body.deviceLabel.slice(0, 80) : "Device Passkey",
        createdAt: new Date().toISOString(),
      });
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
    clearPasskeyChallenge(res, "register");
    return res;
  } catch {
    return NextResponse.json({ error: "Passkey registration failed. Please try again." }, { status: 400 });
  }
}
