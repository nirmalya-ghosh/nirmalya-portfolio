import { relayVisit, position } from "@/lib/visit-relay";
import {createHmac} from "node:crypto";
import { getOwnerSession, ownerOrigin } from "@/lib/auth";
import { publicPath } from "@/lib/traffic";
import { eligibility } from "@/lib/eligibility";
import { after } from "next/server";
import { deliver, flushSessionSheet } from "@/lib/analytics-delivery";
import { db, snapshot, type Job } from "@/lib/analytics-db";
import { actions, sections, type Entry, type TechMeta, type VisitEvent } from "@/lib/insights";

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

function label(value: unknown) {
  return typeof value === "string" ? value.replace(/[^\w .-]/g, "").slice(0, 64) : "";
}

function cleanText(value: unknown, max = 48) {
  return typeof value === "string" ? value.replace(/[^\w ./:-]/g, "").slice(0, max) : "";
}

function parseTech(raw: unknown): TechMeta | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const src = raw as Record<string, unknown>;
  const dpr =
    typeof src.dpr === "number" && Number.isFinite(src.dpr) ? Math.min(4, Math.max(0.5, src.dpr)) : undefined;
  return {
    screen: cleanText(src.screen, 20),
    viewport: cleanText(src.viewport, 20),
    orientation:
      src.orientation === "portrait" || src.orientation === "landscape" ? src.orientation : undefined,
    dpr,
    colorScheme: src.colorScheme === "dark" || src.colorScheme === "light" ? src.colorScheme : undefined,
    reducedMotion: src.reducedMotion === "yes" || src.reducedMotion === "no" ? src.reducedMotion : undefined,
    touch: src.touch === "yes" || src.touch === "no" ? src.touch : undefined,
    connection: cleanText(src.connection, 16),
    cookiesEnabled:
      src.cookiesEnabled === "yes" || src.cookiesEnabled === "no" ? src.cookiesEnabled : undefined,
    pwa: src.pwa === "standalone" || src.pwa === "browser" ? src.pwa : undefined,
    language: cleanText(src.language, 24),
    timezone: cleanText(src.timezone, 48),
  };
}

function parseUA(ua: string) {
  const browserMatch =
    ua.match(/Edg\/([\d.]+)/) ||
    ua.match(/Firefox\/([\d.]+)/) ||
    ua.match(/FxiOS\/([\d.]+)/) ||
    ua.match(/Chrome\/([\d.]+)/) ||
    ua.match(/CriOS\/([\d.]+)/) ||
    ua.match(/Version\/([\d.]+).*Safari/);
  const browser = /Edg/.test(ua)
    ? "Edge"
    : /Firefox|FxiOS/.test(ua)
      ? "Firefox"
      : /Chrome|CriOS/.test(ua)
        ? "Chrome"
        : /Safari/.test(ua)
          ? "Safari"
          : "Other";
  const browserVersion = browserMatch ? browserMatch[1].split(".")[0] : "";
  const os = /Windows NT 10/i.test(ua)
    ? "Windows"
    : /Windows/i.test(ua)
      ? "Windows"
      : /Android/i.test(ua)
        ? "Android"
        : /iPhone|iPad|iPod/i.test(ua)
          ? "iOS"
          : /Mac OS X/i.test(ua)
            ? "macOS"
            : /Linux/i.test(ua)
              ? "Linux"
              : "Other";
  const device = /iPad|Tablet/i.test(ua)
    ? "Tablet"
    : /Mobile|Android|iPhone|iPod/i.test(ua)
      ? "Mobile"
      : "Desktop";
  return { browser, browserVersion, os, device };
}

function decodeHeader(value: string | null) {
  if (!value) return "";
  try {
    return decodeURIComponent(value)
      .replace(/[^\p{L}\p{M}\d .'-]/gu, "")
      .slice(0, 80);
  } catch {
    return "";
  }
}

function parse(value: VisitEvent, headers: Headers): Entry | null {
  if (
    ![value.visitor, value.session, value.event].every((id) => typeof id === "string" && uuid.test(id)) ||
    !["start", "page", "activity"].includes(value.kind) ||
    typeof value.path !== "string" ||
    !publicPath.test(value.path) ||
    !Array.isArray(value.clicks) ||
    value.clicks.length > 10 ||
    !value.clicks.every((c) => actions.includes(c)) ||
    !Number.isInteger(value.depth) ||
    value.depth < 0 ||
    value.depth > 100
  )
    return null;
  const times: Record<string, number> = {};
  for (const [section, seconds] of Object.entries(value.times)) {
    if (
      !(sections.includes(section) || section === "Other" || section === value.path) ||
      !Number.isInteger(seconds) ||
      seconds < 0 ||
      seconds > 3600
    )
      return null;
    times[section] = seconds;
  }
  const { browser, browserVersion, os, device } = parseUA(headers.get("user-agent") || "");
  return {
    visitor: value.visitor,
    session: value.session,
    event: value.event,
    kind: value.kind,
    path: value.path,
    source: label(value.source),
    medium: label(value.medium),
    campaign: label(value.campaign),
    depth: value.depth,
    times,
    clicks: value.clicks,
    tech: parseTech(value.tech),
    at: new Date().toISOString(),
    browser,
    browserVersion,
    os,
    device,
    country: label(headers.get("x-vercel-ip-country")) || "Unknown",
    region: decodeHeader(headers.get("x-vercel-ip-country-region")),
    city: decodeHeader(headers.get("x-vercel-ip-city")),
    timezone: cleanText(headers.get("x-vercel-ip-timezone"), 48),
  };
}

export async function POST(req: Request) {
  const skip = () => new Response(null, { status: 204 });
  if (req.headers.get("origin") !== ownerOrigin().origin) return skip();
  const reason = await eligibility(req);
  const opted = /(?:^|;\s*)ng_relay=yes(?:;|$)/.test(req.headers.get("cookie") || "") && /(?:^|;\s*)ng_analytics=yes(?:;|$)/.test(req.headers.get("cookie") || "");
  const owner = opted && (reason === "OWNER_AUTHENTICATED" || reason === "OWNER_DEVICE");
  if (!owner && !["ELIGIBLE_VISITOR", "SUSPECTED_AUTOMATION"].includes(reason)) {
    if (["CONFIRMED_BOT", "LINK_PREVIEW", "MONITORING", "AUTOMATED_TEST"].includes(reason))
      await db("rpc/ng_count", { reason_key: reason });
    return skip();
  }
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length") || Infinity) > 6144
  )
    return new Response(null, { status: 400 });
  let event: Entry & { tab: string; pageView: string; timestamp: number; checkpoint: boolean; closing: boolean }, geo: number[] | undefined;
  try {
    const body = await req.json();
    if (opted && body.sharedOnce === true) geo = position(body.geo);
    const entry = parse(body, req.headers);
    if (
      !entry ||
      !uuid.test(body.tab) ||
      !uuid.test(body.pageView) ||
      !Number.isSafeInteger(body.timestamp) ||
      Math.abs(Date.now() - body.timestamp) > 120000
    )
      throw Error();
    event = {
      ...entry,
      tab: body.tab,
      pageView: body.pageView,
      checkpoint: body.checkpoint === true,
      closing: body.closing === true && body.checkpoint === true && entry.kind === "activity",
      timestamp: body.timestamp,
    };
  } catch {
    return new Response(null, { status: 400 });
  }
  const alert = (sid: string) => after(() => relayVisit(event, sid, owner, geo));
  if (owner) {
    alert(event.session);
    return Response.json({ session: event.session });
  }
  const session = await db<string | null>("rpc/ng_ingest", {
    e: event,
    rate_key:createHmac("sha256",process.env.AUTH_SECRET!).update(Math.floor(Date.now()/60000)+":"+(req.headers.get("x-vercel-forwarded-for")||event.visitor)).digest("hex"),
    classification: reason === "SUSPECTED_AUTOMATION" ? "Suspected automation" : "Visitor",
  });
  if (session && process.env.VERCEL_ENV === "production") {
    if (opted && reason === "ELIGIBLE_VISITOR") alert(session);
    if (event.closing) {
      const eid = event.event;
      after(async () => {
        // Keep refreshes and a second open tab from producing false exits.
        await new Promise((resolve) => setTimeout(resolve, 5000));
        const [job] = await db<Job[]>("rpc/ng_exit_mail", { sid: session, eid });
        // The final snapshot is independent of SMTP. No synthetic visitor or second email.
        const result = await Promise.allSettled([flushSessionSheet(session), job && deliver(job)]);
        if (result.some(r => r.status === "rejected")) console.warn("Exit report deferred to worker");
      });
    } else if (event.kind === "start" || event.kind === "page" ||
        event.clicks.some(action => ["Download","Contact sent","Email","Copy email"].includes(action))) {
      after(() => flushSessionSheet(session));
    }
  }
  return Response.json({ session });
}
export async function GET(req: Request) {
  if (!(await getOwnerSession())) return new Response(null, { status: 401 });
  const offset = Number(new URL(req.url).searchParams.get("offset"));
  if (!Number.isSafeInteger(offset) || offset < 0) return new Response(null, { status: 400 });
  return Response.json(
    (await snapshot()).entries.slice(offset, offset + 500).map((e) => ({ ...e, bucket: undefined })),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
