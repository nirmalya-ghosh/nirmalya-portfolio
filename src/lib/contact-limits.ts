import { isIP } from "node:net";
import { claimSecuritySlot } from "./security-store";

const MAX_BYTES = 24 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MESSAGES_PER_WINDOW = 3;

export class ContactPayloadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function readContactPayload(req: Request) {
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ContactPayloadError("Send the form as JSON.", 415);
  }
  if (Number(req.headers.get("content-length")) > MAX_BYTES) {
    throw new ContactPayloadError("This message is too large.", 413);
  }
  const reader = req.body?.getReader();
  if (!reader) throw new ContactPayloadError("Missing message.", 400);
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) {
        await reader.cancel().catch(() => {});
        throw new ContactPayloadError("This message is too large.", 413);
      }
      chunks.push(value);
    }
    const json: unknown = JSON.parse(Buffer.concat(chunks, bytes).toString("utf8"));
    if (!json || typeof json !== "object" || Array.isArray(json)) throw new Error();
    const body = json as Record<string, unknown>;
    return { name: readField(body.name), email: readField(body.email),
      subject: readField(body.subject), message: readField(body.message) };
  } catch (error) {
    if (error instanceof ContactPayloadError) throw error;
    throw new ContactPayloadError("Invalid contact form data.", 400);
  } finally {
    reader.releaseLock();
  }
}

function readField(value: unknown) {
  if (value === undefined) return "";
  if (typeof value !== "string") throw new Error();
  return value.trim();
}

export async function reserveContactSubmission(req: Request) {
  const forwarded = process.env.VERCEL ? req.headers.get("x-vercel-forwarded-for")?.trim() : undefined;
  const source = forwarded && isIP(forwarded) ? forwarded : "unknown";
  const now = Date.now();
  const window = Math.floor(now / WINDOW_MS);
  const expiresAt = (window + 1) * WINDOW_MS;
  for (let slot = 0; slot < MESSAGES_PER_WINDOW; slot++) {
    if (await claimSecuritySlot("contact", `${window}:${source}:${slot}`, expiresAt)) return 0;
  }
  return Math.max(1, Math.ceil((expiresAt - now) / 1000));
}
