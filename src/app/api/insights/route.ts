import { after } from "next/server";
import { createHmac } from "node:crypto";
import nodemailer from "nodemailer";
import { getOwnerSession, ownerOrigin } from "@/lib/auth";
import { supabasePortfolioTable } from "@/lib/security-store";
import { actions, sections, duration, ranked, ist, type Entry, type VisitEvent } from "@/lib/insights";

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const route = /^\/(?:projects(?:\/[\w-]{1,100})?|achievements|research)?$/;
function label(value: unknown) {
  return typeof value === "string" ? value.replace(/[^\w .-]/g, "").slice(0, 64) : "";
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
  const ua = headers.get("user-agent") || "";
  const browser = /Edg/.test(ua)
    ? "Edge"
    : /Firefox|FxiOS/.test(ua)
      ? "Firefox"
      : /Chrome|CriOS/.test(ua)
        ? "Chrome"
        : /Safari/.test(ua)
          ? "Safari"
          : "Other";
  return {
    visitor: value.visitor,
    session: value.session,
    event: value.event,
    kind: value.kind,
    path: value.path,
    source: label(value.source),
    campaign: label(value.campaign),
    depth: value.depth,
    times,
    clicks: value.clicks,
    at: new Date().toISOString(),
    browser,
    country: label(headers.get("x-vercel-ip-country")) || "Unknown",
    device: /Mobile|Android|iPad/i.test(ua) ? "Mobile/tablet" : "Desktop",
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

async function notify(entry: Entry) {
  const prefix = "visit-" + entry.visitor + "-";
  const visits = await count("id=like." + prefix + "*-start");
  const res = await rows("id=like." + prefix + entry.session + "-*&select=data&order=updated_at.asc");
  const history: { data: Entry }[] = await res.json();
  const totals: Record<string, number> = {};
  for (const { data } of history) {
    for (const [key, seconds] of Object.entries(data.times)) totals[key] = (totals[key] || 0) + seconds;
  }
  const title = entry.kind === "start" ? "New visit" : entry.clicks[0] || "Visit update";
  const lines = [
    ist(entry.at),
    "Visitor " + entry.visitor.slice(0, 8) + " · " + visits + " visits",
    [entry.country, entry.device, entry.browser].join(" · "),
    [entry.path, entry.source, entry.campaign].filter(Boolean).join(" · "),
    "Maximum scroll " + Math.max(...history.map((row) => row.data.depth)) + "%",
    ...ranked(totals).map(([section, seconds]) => section + " — " + duration(seconds)),
    history.flatMap((row) => row.data.clicks).join(" → "),
  ];
  const to = "nirmalyaghosh2127@gmail.com";
  const user = process.env.GMAIL_USER || to;
  const mail = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "") },
  });
  await mail.sendMail({
    from: user,
    to,
    subject: "Portfolio · " + title + " · " + entry.visitor.slice(0, 8),
    text: lines.join("\n"),
  });
}

export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== ownerOrigin().origin ||
    (await getOwnerSession()) ||
    /bot|spider|crawler|preview/i.test(req.headers.get("user-agent") || "")
  )
    return new Response(null, { status: 204 });
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length") || Infinity) > 4096
  )
    return new Response(null, { status: 400 });
  let entry;
  try {
    entry = parse(await req.json(), req.headers);
  } catch {
    entry = null;
  }
  if (!entry) return new Response(null, { status: 400 });
  const data = entry;
  const bucket = createHmac("sha256", process.env.AUTH_SECRET!)
    .update(
      Math.floor(Date.now() / 60000) + "|" + (req.headers.get("x-vercel-forwarded-for") || "local"),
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
  if ((await result.json()).length && recent < 20) {
    after(async () => {
      try {
        await notify(data);
      } catch {
        console.error("Portfolio analytics notification failed");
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
