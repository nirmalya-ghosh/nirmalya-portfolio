import { db } from "@/lib/analytics-db";
import { ownerOrigin } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { authCookie, getOwnerSession } from "@/lib/auth";
import {
  listOwnerDevices,
  OWNER_DEVICE_COOKIE,
  renameDevice,
  registerOwnerDevice,
  buildOwnerDeviceCookie,
  readOwnerDeviceToken,
  revokeOwnerDevice,
} from "@/lib/owner-device";

const UUID_RE = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

export async function GET(req: NextRequest) {
  if (!(await getOwnerSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const current = readOwnerDeviceToken(req.cookies.get(OWNER_DEVICE_COOKIE)?.value);
  const devices = await listOwnerDevices();
  return NextResponse.json(
    {
      currentDeviceId: devices.find(d=>d.id===current?.deviceId)?.id||null,
      devices,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  if (!(await getOwnerSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    if (req.headers.get("origin") !== ownerOrigin().origin) return new Response(null, { status: 403 });
    const { action, deviceId, label, visitorId, session, operation } = await req.json();
    if (action === "register") {
      const current = readOwnerDeviceToken(req.cookies.get(OWNER_DEVICE_COOKIE)?.value);
      const device = await registerOwnerDevice({
        existingDeviceId: current?.deviceId,
        ua: req.headers.get("user-agent") || "",
        ip: req.headers.get("x-vercel-forwarded-for") || "",
      });
      const res = NextResponse.json({ ok: true });
      res.cookies.set(buildOwnerDeviceCookie(device.id));
      return res;
    }
    if (action === "rename" && UUID_RE.test(deviceId) && typeof label === "string" && label.trim())
      return NextResponse.json({ ok: await renameDevice(deviceId, label.trim().slice(0, 48)) });
    if (!UUID_RE.test(visitorId) || !UUID_RE.test(session)) return new Response(null, { status: 400 });
    const manual = action === "restore" || action === "exclude";
    if (manual && !UUID_RE.test(operation)) return new Response(null, { status: 400 });
    await db("rpc/ng_exclude", {
      v: visitorId,
      candidate: session,
      op: manual ? operation : "login:" + session,
      flag: action !== "restore",
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
export async function DELETE(req: NextRequest) {
  if (!(await getOwnerSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const deviceId = req.nextUrl.searchParams.get("id") || "";
  if (!UUID_RE.test(deviceId)) {
    return NextResponse.json({ error: "Invalid device ID" }, { status: 400 });
  }
  const ok = await revokeOwnerDevice(deviceId);
  const res = NextResponse.json({ ok });
  const current = readOwnerDeviceToken(req.cookies.get(OWNER_DEVICE_COOKIE)?.value);
  if (current?.deviceId === deviceId) {
    res.cookies.set(authCookie(OWNER_DEVICE_COOKIE, "", 0));
  }
  return res;
}
