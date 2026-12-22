import { createHmac } from "node:crypto";
import type { Entry } from "./insights";

export function position(value: unknown) {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) return;
  const [lat, lon, accuracy] = value as number[];
  if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && accuracy >= 0)
    return [lat, lon, Math.ceil(accuracy)];
}

export async function relayVisit(e: Entry & { closing: boolean; timestamp: number },
  session: string, owner: boolean, geo?: number[]) {
  const key = process.env.VISIT_RELAY_KEY;
  const target = process.env.VISIT_RELAY_ID?.trim();
  if (process.env.VERCEL_ENV !== "production" || !key || !target || !/^[\w-]{40,150}$/.test(target)) return;
  const tag = (s: string) => createHmac("sha256", key).update(s).digest("hex").slice(0, 12);
  const scope = owner ? "owner/" : "visitor/";
  const packet = {
    key, id: tag(scope + session), event: tag("event/" + e.event),
    info: {
      owner, user: tag(scope + "browser/" + e.visitor), source: e.source || "Direct",
      area: [e.city, e.region, e.country].filter(Boolean).join(", "),
      device: e.device, os: e.os, browser: [e.browser, e.browserVersion].join(" "),
    },
    at: e.timestamp, closing: e.closing, path: e.path, kind: e.kind,
    tech: e.tech, depth: e.depth, times: e.times, clicks: e.clicks, geo,
  };
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch("https://script.google.com/macros/s/" + target + "/exec?relay=1", {
        method: "POST", redirect: "error", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(packet), signal: AbortSignal.timeout(14000),
      });
      if (res.ok && (await res.text()).includes("RELAY_OK")) return;
    } catch { /* Never log the event, URL or key. */ }
  }
  console.warn("Portfolio alert not confirmed");
}