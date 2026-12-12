import crypto from "node:crypto";
import { cookies } from "next/headers";
import { OWNER_EMAIL } from "./default-data";

export const SESSION_COOKIE_NAME = "ng_owner_session";
const SESSION_TTL_SECONDS = 2 * 60 * 60;
const PENDING_TTL_SECONDS = 10 * 60;

type AuthStage = "pending_passkey_enroll" | "pending_passkey_verify" | "verified";

export interface OwnerSession {
  id: string;
  email: string;
  stage: AuthStage;
  exp: number;
}

export function ownerAuthConfigured() {
  return Boolean(process.env.AUTH_SECRET?.trim());
}

export function ownerOrigin() {
  return new URL(process.env.OWNER_AUTH_ORIGIN ||
    (process.env.VERCEL ? "https://nirmalya-portfolio.vercel.app" : "http://localhost:3000"));
}

export function signAuthValue(purpose: string, payload: object): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) throw new Error("Owner authentication is unavailable");
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret)
    .update(`${purpose}:${encoded}`).digest("base64url");
  return `${encoded}.${signature}`;
}

export function readAuthValue<T extends { exp: number }>(purpose: string, token?: string): T | null {
  if (!token || !ownerAuthConfigured() || !/^[\w-]+\.[\w-]+$/.test(token)) return null;
  const [encoded] = token.split(".");
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
    const actual = Buffer.from(token);
    const expected = Buffer.from(signAuthValue(purpose, payload));
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
    if (!Number.isSafeInteger(payload.exp) || payload.exp <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function authCookie(name: string, value: string, maxAge: number, path = "/") {
  return { name, value, maxAge, path, httpOnly: true, sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" };
}

export function ownerSessionCookie(stage: AuthStage) {
  const lifetime = stage === "verified" ? SESSION_TTL_SECONDS : PENDING_TTL_SECONDS;
  const token = signAuthValue("owner-session-v2", {
    id: crypto.randomUUID(), email: OWNER_EMAIL, stage, exp: Date.now() + lifetime * 1000,
  });
  return authCookie(SESSION_COOKIE_NAME, token, lifetime);
}

export async function getRawOwnerSession(): Promise<OwnerSession | null> {
  const raw = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const session = readAuthValue<OwnerSession>("owner-session-v2", raw);
  return session?.email === OWNER_EMAIL && typeof session.id === "string" ? session : null;
}

export async function getOwnerSession(): Promise<OwnerSession | null> {
  const session = await getRawOwnerSession();
  return session?.stage === "verified" ? session : null;
}

export async function requireOwnerSession(): Promise<OwnerSession> {
  const session = await getOwnerSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session;
}
