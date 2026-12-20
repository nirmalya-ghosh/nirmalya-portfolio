import { isIP } from "node:net";
import { after } from "next/server";
import { createHmac } from "node:crypto";
import nodemailer from "nodemailer";
import { getOwnerSession, ownerOrigin } from "@/lib/auth";
import { checkLikelyOwner, isOwnerDeviceExcluded } from "@/lib/owner-device";
import { supabasePortfolioTable } from "@/lib/security-store";
import { insightsEmail } from "@/lib/insights-email";
import { syncSessionToSheet } from "@/lib/sheets-sync";
import {
  actions,
  buildSessionSummary,
  sections,
  type EmailLocation,
  type Entry,
  type TechMeta,
  type VisitEvent,
} from "@/lib/insights";

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const route = /^\/(?:projects(?:\/(?:stories|[\w-]{1,100}))?|achievements|research|recruiter|writing)?$/;

function label(value: unknown) {
  return typeof value === "string" ? value.replace(/[^\w .-]/g, "").slice(0, 64) : "";
}

function cleanText(value: unknown, max = 48) {
  return typeof value === "string" ? value.replace(/[^\w ./:-]/g, "").slice(0, max) : "";
}

function parseTech(raw: unknown): TechMeta | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const src = raw as Record<string, unknown>;
  const dpr = typeof src.dpr === "number" && Number.isFinite(src.dpr) ? Math.min(4, Math.max(0.5, src.dpr)) : undefined;
  return {
    screen: cleanText(src.screen, 20),
    viewport: cleanText(src.viewport, 20),
    orientation: src.orientation === "portrait" || src.orientation === "landscape" ? src.orientation : undefined,
    dpr,
    colorScheme: src.colorScheme === "dark" || src.colorScheme === "light" ? src.colorScheme : undefined,
    reducedMotion: src.reducedMotion === "yes" || src.reducedMotion === "no" ? src.reducedMotion : undefined,
    touch: src.touch === "yes" || src.touch === "no" ? src.touch : undefined,
    connection: cleanText(src.connection, 16),
    cookiesEnabled: src.cookiesEnabled === "yes" || src.cookiesEnabled === "no" ? src.cookiesEnabled : undefined,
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
    ![value.visitor, value.session, value.event].every(
      (id) => typeof id === "string" && uuid.test(id),
    ) ||
    !["start", "page", "activity", "summary"].includes(value.kind) ||
    typeof value.path !== "string" ||
    !route.test(value.path) ||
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

async function rows(query: string, init: RequestInit = {}) {
  const table = supabasePortfolioTable();
  if (!table) throw new Error("Missing storage");
  const res = await fetch(table.url + "?" + query, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: { ...table.headers, "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) throw new Error("Insights storage unavailable");
  return res;
}

async function count(filter: string) {
  const res = await rows(filter + "&select=id", { method: "HEAD", headers: { Prefer: "count=exact" } });
  const total = Number(res.headers.get("content-range")?.split("/")[1]);
  if (!Number.isFinite(total)) throw new Error("Count unavailable");
  return total;
}

// Raw IP & GPS coordinates go only to the mailer (and consented GPS link to private Sheet), never into Supabase.
function emailLocation(headers: Headers, position: unknown): EmailLocation {
  const ip = headers.get("x-vercel-forwarded-for")?.trim() || "";
  const city = decodeHeader(headers.get("x-vercel-ip-city"));
  const region = decodeHeader(headers.get("x-vercel-ip-country-region"));
  const timezone = cleanText(headers.get("x-vercel-ip-timezone"), 48);
  const network: EmailLocation = { ip: isIP(ip) ? ip : "Unavailable", city, region, timezone };
  if (!position || typeof position !== "object") return network;
  const { latitude, longitude, accuracy } = position as Record<string, unknown>;
  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180 ||
    typeof accuracy !== "number" ||
    !Number.isFinite(accuracy) ||
    accuracy < 0
  )
    return network;
  return { ...network, position: { latitude, longitude, accuracy } };
}

async function claimSessionEmail(data: Entry) {
  // Uses a non-"visit-" prefix so lock rows never appear in history, counts, or Owner Insights.
  const mailLockId = ["visitmail", data.visitor, data.session].join("-");
  const res = await rows("select=id&on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ id: mailLockId, data: {}, updated_at: data.at }),
  });
  const inserted = (await res.json()) as { id: string }[];
  return inserted.length > 0 ? mailLockId : null;
}

async function releaseSessionEmail(mailLockId: string) {
  const params = new URLSearchParams({ id: `eq.${mailLockId}` });
  await rows(params.toString(), { method: "DELETE" }).catch(() => {});
}

async function loadSessionContext(entry: Entry) {
  const prefix = "visit-" + entry.visitor + "-";
  const visits = await count("id=like." + prefix + "*-start");
  const res = await rows("id=like." + prefix + entry.session + "-*&select=data&order=updated_at.asc");
  const history: { data: Entry }[] = await res.json();
  return { visits, history: history.map(({ data }) => data) };
}

async function notify(
  entry: Entry,
  history: Entry[],
  visits: number,
  location?: EmailLocation,
) {
  const to = "nirmalyaghosh2127@gmail.com";
  const user = process.env.GMAIL_USER || to;
  const mail = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "") },
  });
  await mail.sendMail({
    from: user,
    to,
    ...insightsEmail(entry, history, visits, location),
  });
}

const HIGH_INTENT_ACTIONS = new Set(["Resume", "Download", "Contact sent", "Copy email"]);

export async function POST(req: Request) {
  if (
    (process.env.VERCEL && process.env.VERCEL_ENV !== "production") ||
    req.headers.get("origin") !== ownerOrigin().origin ||
    (await getOwnerSession()) ||
    (await isOwnerDeviceExcluded()) ||
    /bot|spider|crawler|preview/i.test(req.headers.get("user-agent") || "")
  )
    return new Response(null, { status: 204 });
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length") || Infinity) > 6144
  )
    return new Response(null, { status: 400 });
  let entry;
  let location: EmailLocation | undefined;
  try {
    const body = await req.json();
    entry = parse(body, req.headers);
    if (body.networkDetails === true) location = emailLocation(req.headers, body.position);
  } catch {
    entry = null;
  }
  if (!entry) return new Response(null, { status: 400 });
  const data = entry;
  const rawIp = req.headers.get("x-vercel-forwarded-for") || "";
  const isLikelyOwner = await checkLikelyOwner(rawIp, data.os || "", data.browser);
  data.trafficClass = isLikelyOwner ? "Likely Owner" : "Visitor";
  const bucket = createHmac("sha256", process.env.AUTH_SECRET!)
    .update(
      Math.floor(Date.now() / 60000) + "|" + (rawIp || "local"),
    )
    .digest("hex");
  const recent = await count(
    "id=like.visit-*&updated_at=gte." +
      new Date(Date.now() - 60000).toISOString() +
      "&data->>bucket=eq." +
      bucket,
  );
  if (recent >= 40) return new Response(null, { status: 429 });
  const suffix = data.kind === "start" ? "start" : data.event;
  const id = ["visit", data.visitor, data.session, suffix].join("-");
  const result = await rows("select=id&on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ id, data: { ...data, bucket }, updated_at: data.at }),
  });
  const inserted = (await result.json()).length > 0;
  const shouldSyncSheet =
    data.kind === "start" ||
    data.kind === "summary" ||
    data.clicks.some((click) => HIGH_INTENT_ACTIONS.has(click));
  const shouldEmail = data.kind === "summary" && recent < 20 && !isLikelyOwner;

  if (inserted && (shouldSyncSheet || shouldEmail)) {
    after(async () => {
      try {
        const { visits, history } = await loadSessionContext(data);
        if (shouldSyncSheet) {
          const summary = buildSessionSummary(data, history, visits, location);
          await syncSessionToSheet(data.session, summary.sheetRow);
        }
        if (shouldEmail) {
          let lockId: string | null = null;
          try {
            lockId = await claimSessionEmail(data);
            if (lockId) await notify(data, history, visits, location);
          } catch {
            if (lockId) await releaseSessionEmail(lockId);
            console.error("Portfolio analytics notification failed");
          }
        }
      } catch {
        console.error("Portfolio analytics post-processing failed");
      }
    });
  }
  return new Response(null, { status: 204 });
}

export async function GET(req: Request) {
  if (!(await getOwnerSession())) return new Response(null, { status: 401 });
  const offset = Number(new URL(req.url).searchParams.get("offset"));
  if (!Number.isSafeInteger(offset) || offset < 0) return new Response(null, { status: 400 });
  const res = await rows(
    "id=like.visit-*&select=data&order=updated_at.desc,id.desc&limit=500&offset=" + offset,
  );
  const records: { data: Entry & { bucket?: string } }[] = await res.json();
  return Response.json(
    records.map(({ data }) => {
      delete data.bucket;
      return data;
    }),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
