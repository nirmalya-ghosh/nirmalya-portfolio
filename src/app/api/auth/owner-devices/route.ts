import { NextRequest, NextResponse } from "next/server";
import { authCookie, getOwnerSession } from "@/lib/auth";
import {
  listOwnerDevices,
  OWNER_DEVICE_COOKIE,
  purgeVisitorEvents,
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
      currentDeviceId: current?.deviceId || null,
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
    const body = (await req.json()) as { visitorId?: unknown };
    if (typeof body.visitorId !== "string" || !UUID_RE.test(body.visitorId)) {
      return NextResponse.json({ error: "Invalid visitor ID" }, { status: 400 });
    }
    const purged = await purgeVisitorEvents(body.visitorId);
    return NextResponse.json({ ok: purged });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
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
