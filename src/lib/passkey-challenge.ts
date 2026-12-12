import { NextRequest, NextResponse } from "next/server";
import { authCookie, ownerOrigin, readAuthValue, signAuthValue, type OwnerSession } from "./auth";
import { claimSecuritySlot } from "./security-store";

type Operation = "register" | "authenticate";
const LIFETIME = 300;
const purpose = "owner-passkey-challenge-v1";

interface PasskeyChallenge {
  challenge: string;
  sessionId: string;
  operation: Operation;
  exp: number;
}

function cookieName(operation: Operation) {
  return `ng_passkey_${operation}`;
}

export function getPasskeyOptions(req: NextRequest) {
  const origin = ownerOrigin();
  if (req.headers.get("host") !== origin.host) return null;
  return { rpID: origin.hostname, expectedOrigin: origin.origin };
}

export function sendPasskeyChallenge<T extends { challenge: string }>(
  options: T,
  operation: Operation,
  session: OwnerSession,
) {
  const value = signAuthValue(purpose, {
    challenge: options.challenge, sessionId: session.id, operation,
    exp: Date.now() + LIFETIME * 1000,
  });
  const res = NextResponse.json(options, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(authCookie(cookieName(operation), value, LIFETIME));
  return res;
}

export async function consumePasskeyChallenge(
  req: NextRequest,
  operation: Operation,
  session: OwnerSession,
) {
  const value = req.cookies.get(cookieName(operation))?.value;
  const data = readAuthValue<PasskeyChallenge>(purpose, value);
  if (!data || data.operation !== operation || data.sessionId !== session.id) return null;
  const claimed = await claimSecuritySlot("passkey", data.challenge, data.exp);
  return claimed ? data.challenge : null;
}

export function clearPasskeyChallenge(res: NextResponse, operation: Operation) {
  res.cookies.set(authCookie(cookieName(operation), "", 0));
}
