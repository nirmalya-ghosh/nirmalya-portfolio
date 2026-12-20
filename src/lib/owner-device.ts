import crypto from "node:crypto";
import { cookies } from "next/headers";
import { authCookie, ownerAuthConfigured, readAuthValue, signAuthValue } from "./auth";
import { supabasePortfolioTable } from "./security-store";

export const OWNER_DEVICE_COOKIE = "ng_owner_device";
const DEVICE_COOKIE_PURPOSE = "owner-device-exclude-v1";
const DEVICE_TTL_SECONDS = 365 * 24 * 60 * 60;
const IP_HEURISTIC_TTL_MS = 72 * 60 * 60 * 1000;
const DEVICE_ROW_PREFIX = "ownerdev-";
const UUID_RE = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

interface OwnerDeviceToken {
  deviceId: string;
  purpose: "analytics_exclude";
  exp: number;
}

export interface StoredOwnerDevice {
  id: string;
  label: string;
  os: string;
  browser: string;
  registeredAt: string;
  lastSeenAt: string;
  ipSig?: string;
  ipSigExpiresAt?: number;
}

export function hashOwnerNetwork(ip: string, os: string, browser: string): string | undefined {
  const secret = process.env.AUTH_SECRET?.trim();
  const cleanIp = ip.trim();
  if (!secret || !cleanIp || cleanIp === "local" || cleanIp === "Unavailable") return undefined;
  return crypto.createHmac("sha256", secret).update(`owner-ip:${cleanIp}|${os}|${browser}`).digest("hex");
}

export function parseSimpleUA(ua: string) {
  const browser = /Edg/.test(ua)
    ? "Edge"
    : /Firefox|FxiOS/.test(ua)
      ? "Firefox"
      : /Chrome|CriOS/.test(ua)
        ? "Chrome"
        : /Safari/.test(ua)
          ? "Safari"
          : "Other";
  const os = /Windows/i.test(ua)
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
  return { os, browser };
}

export function buildOwnerDeviceCookie(deviceId: string) {
  const token = signAuthValue(DEVICE_COOKIE_PURPOSE, {
    deviceId,
    purpose: "analytics_exclude",
    exp: Date.now() + DEVICE_TTL_SECONDS * 1000,
  } satisfies OwnerDeviceToken);
  return authCookie(OWNER_DEVICE_COOKIE, token, DEVICE_TTL_SECONDS);
}

export function readOwnerDeviceToken(rawCookie?: string): OwnerDeviceToken | null {
  const token = readAuthValue<OwnerDeviceToken>(DEVICE_COOKIE_PURPOSE, rawCookie);
  if (!token || token.purpose !== "analytics_exclude" || !UUID_RE.test(token.deviceId)) {
    return null;
  }
  return token;
}

export async function getOwnerDeviceFromCookies(): Promise<OwnerDeviceToken | null> {
  if (!ownerAuthConfigured()) return null;
  const raw = (await cookies()).get(OWNER_DEVICE_COOKIE)?.value;
  return readOwnerDeviceToken(raw);
}

async function storeFetch(query: string, init: RequestInit = {}) {
  const table = supabasePortfolioTable();
  if (!table) return null;
  const res = await fetch(`${table.url}?${query}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
    headers: { ...table.headers, "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) throw new Error("Owner device store unavailable");
  return res;
}

export async function registerOwnerDevice(input: {
  existingDeviceId?: string;
  ua: string;
  ip: string;
}): Promise<StoredOwnerDevice> {
  const now = new Date().toISOString();
  const { os, browser } = parseSimpleUA(input.ua);
  const id =
    input.existingDeviceId && UUID_RE.test(input.existingDeviceId)
      ? input.existingDeviceId
      : crypto.randomUUID();
  const rowId = `${DEVICE_ROW_PREFIX}${id}`;
  const ipSig = hashOwnerNetwork(input.ip, os, browser);

  let registeredAt = now;
  let savedLabel = "";
  try {
    const existingRes = await storeFetch(`id=eq.${encodeURIComponent(rowId)}&select=data`);
    if (existingRes) {
      const existingRows = (await existingRes.json()) as { data: Partial<StoredOwnerDevice> }[];
      if (existingRows[0]?.data?.registeredAt) {
        registeredAt = existingRows[0].data.registeredAt;
        savedLabel = existingRows[0].data.label || "";
      }
    }
  } catch {
    // keep now
  }

  const record: StoredOwnerDevice = {
    id,
    label: savedLabel || `${os} · ${browser}`,
    os,
    browser,
    registeredAt,
    lastSeenAt: now,
    ...(ipSig ? { ipSig, ipSigExpiresAt: Date.now() + IP_HEURISTIC_TTL_MS } : {}),
  };

  try {
    const persisted = await storeFetch("on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ id: rowId, data: record, updated_at: now }),
    });
    if (!persisted && process.env.VERCEL) throw Error();
  } catch {
    throw Error("Failed to register owner browser");
  }

  return record;
}

export async function isOwnerDeviceExcluded(rawCookie?: string): Promise<boolean> {
  const token = rawCookie ? readOwnerDeviceToken(rawCookie) : await getOwnerDeviceFromCookies();
  if (!token) return false;
  try {
    const rowId = `${DEVICE_ROW_PREFIX}${token.deviceId}`;
    const res = await storeFetch(`id=eq.${encodeURIComponent(rowId)}&select=data,updated_at`);
    if (!res) return true; // Signed cookie still honored when local/no Supabase
    const rows = (await res.json()) as { data: StoredOwnerDevice; updated_at: string }[];
    const row = rows[0];
    if (row && Date.now() - Date.parse(row.data.lastSeenAt) > 300000)
      await modifyDevice(rowId, row.updated_at, { ...row.data, lastSeenAt: new Date().toISOString() });
    return rows.length > 0;
  } catch {
    // Fail safe: don't accidentally track the owner during a transient storage hiccup.
    return true;
  }
}

export async function listOwnerDevices() {
  try {
    const res = await storeFetch(`id=like.${DEVICE_ROW_PREFIX}*&select=data&order=updated_at.desc&limit=50`);
    if (!res) return [];
    const rows = (await res.json()) as { data: StoredOwnerDevice }[];
    const now = Date.now();
    return rows.map(({ data }) => ({
      id: data.id,
      label: data.label,
      os: data.os,
      browser: data.browser,
      registeredAt: data.registeredAt,
      lastSeenAt: data.lastSeenAt,
      heuristicActive: Boolean(data.ipSig && data.ipSigExpiresAt && data.ipSigExpiresAt > now),
    }));
  } catch {
    return [];
  }
}

export async function revokeOwnerDevice(deviceId: string): Promise<boolean> {
  if (!UUID_RE.test(deviceId)) return false;
  const params = new URLSearchParams({ id: `eq.${DEVICE_ROW_PREFIX}${deviceId}` });
  const res = await storeFetch(params.toString(), { method: "DELETE" });
  return Boolean(res);
}

export async function checkLikelyOwner(ip: string, os: string, browser: string): Promise<boolean> {
  const sig = hashOwnerNetwork(ip, os, browser);
  if (!sig) return false;
  try {
    const res = await storeFetch(`id=like.${DEVICE_ROW_PREFIX}*&select=data&limit=50`);
    if (!res) return false;
    const rows = (await res.json()) as { data: StoredOwnerDevice }[];
    const now = Date.now();
    return rows.some(
      ({ data }) =>
        Boolean(data.ipSig && data.ipSigExpiresAt && data.ipSigExpiresAt > now) && data.ipSig === sig,
    );
  } catch {
    return false;
  }
}

async function modifyDevice(id: string, updated: string, data: StoredOwnerDevice) {
  const r = await storeFetch(
    new URLSearchParams({ id: "eq." + id, updated_at: "eq." + updated }).toString(),
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ data, updated_at: new Date().toISOString() }),
    },
  );
  return !!r && (await r.json()).length === 1;
}
export async function renameDevice(deviceId: string, label: string) {
  const id = DEVICE_ROW_PREFIX + deviceId;
  const res = await storeFetch("id=eq." + id + "&select=data,updated_at");
  const row = res && (await res.json())[0];
  return !!row && modifyDevice(id, row.updated_at, { ...row.data, label });
}
