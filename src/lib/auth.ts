import crypto from "crypto";
import { cookies } from "next/headers";
import { OWNER_EMAIL } from "./default-data";

export const SESSION_COOKIE_NAME = "ng_owner_session";
const SESSION_TTL_SECONDS = 60 * 60 * 2; // 2 hours strict session

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "nirmalya-liquid-glass-dev-secret-change-in-prod";
}

export type AuthStage = "pending_face_enroll" | "pending_face_verify" | "verified";

export interface OwnerSession {
  email: string;
  role: "owner";
  stage: AuthStage;
  method: "google" | "google+face" | "google+fingerprint" | "google+webauthn";
  exp: number;
}

export function signSessionToken(payload: Omit<OwnerSession, "exp">): string {
  const fullPayload: OwnerSession = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): OwnerSession | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as OwnerSession;
    if (
      parsed.role !== "owner" ||
      parsed.email.toLowerCase() !== OWNER_EMAIL ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getRawOwnerSession(): Promise<OwnerSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(raw);
}

export async function getOwnerSession(): Promise<OwnerSession | null> {
  const session = await getRawOwnerSession();
  if (!session || session.stage !== "verified") return null;
  return session;
}

export async function requireOwnerSession(): Promise<OwnerSession> {
  const session = await getOwnerSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export function getSessionCookieOptions(token: string) {
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
