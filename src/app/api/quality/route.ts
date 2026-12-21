import { getOwnerSession } from "@/lib/auth";
import { getOwnerDeviceFromCookies, listOwnerDevices } from "@/lib/owner-device";
import { all, db, snapshot, type Job } from "@/lib/analytics-db";
import { cookies } from "next/headers";
import { countPageViews, isProjectPage, ist, istDate } from "@/lib/insights";
import { sheetAudit } from "@/lib/sheets-sync";
export async function GET(req: Request) {
  if (!(await getOwnerSession())) return new Response(null, { status: 401 });
  const dry = new URL(req.url).searchParams.has("audit");
  const [{ sessions, legacy, reviews, entries, eligible }, jobs, counts, devices, device] = await Promise.all(
    [
      snapshot(),
      all<Job>("ng_jobs?order=session,kind"),
      all<{ day: string; reason: string; n: number }>("ng_counts?select=day,reason,n&order=day,reason"),
      listOwnerDevices(),
      getOwnerDeviceFromCookies(),
    ],
  );
  const ids = new Map<string, Set<string>>();
  for (const e of entries) {
    if (!ids.has(e.visitor)) ids.set(e.visitor, new Set());
    ids.get(e.visitor)!.add(e.session);
  }
  const registered = devices.some((d) => d.id === device?.deviceId);
  const mail = jobs.filter((j) => j.kind === "mail"),
    sheets = jobs.filter((j) => j.kind === "sheet");
  const old = legacy.map((r) => r.data);
  const allSessions = new Set([...old.map((e) => e.session), ...sessions.map((s) => s.id)]);
  const raw = allSessions.size;
  const active = eligible.filter((s) => s.state !== "FINALISED");
  const pending = (j: Job) => ["PENDING", "RETRY_PENDING", "CLAIMED"].includes(j.status);
  const reviewed = new Map(reviews.map((r) => [r.session, r.excluded]));
  const day = istDate(new Date().toISOString());
  const today = eligible.filter(s => istDate(s.started) === day);
  const sheetJobs = new Map(sheets.map(j => [j.session, j]));
  const bySession = new Map(sessions.map(s => [s.id, s]));
  const aggregation = dry ? db("rpc/ng_daily_traffic", { ist_day: day })
    .then(() => "Database totals")
    .catch((error: unknown) => error instanceof Error && error.message === "Analytics storage 404"
      ? "Application totals" : "Check unavailable") : undefined;
  const report = dry ? await sheetAudit(sheets.filter(j => j.status === "SENT").map(j => {
    const s = bySession.get(j.session);
    return {
      id: j.session, version: j.version,
      pageViews: s ? countPageViews(s.history) : undefined,
      excluded: s && (s.state === "EXCLUDED" || s.category !== "Visitor"),
    };
  })) : null;
  const checked = Array.isArray(report?.missingOrStale) && Array.isArray(report?.duplicates);
  const lastMail = mail.map(j => j.synced || "").sort().at(-1);
  const delivery = {
    day,
    visits: today.length,
    browsers: new Set(today.map(s => s.visitor)).size,
    views: today.reduce((total, s) => total + countPageViews(s.history), 0),
    accepted: mail.filter(j => j.status === "SENT").length,
    lastAccepted: lastMail ? ist(lastMail) : "None yet",
    current: eligible.filter(s => {
      const job = sheetJobs.get(s.id);
      return job?.status === "SENT" && job.version === s.version;
    }).length,
    eligible: eligible.length,
    issues: jobs.filter(j => j.status === "FAILED" || j.status === "DELIVERY_UNKNOWN").length,
  };
  const metrics = {
    "Existing mail locks honoured": counts
      .filter((c) => c.reason === "MAIL_LOCK")
      .reduce((n, c) => n + c.n, 0),
    "Last Sheets reconciliation":
      counts.filter((c) => c.reason === "RECONCILED").at(-1)?.day || "Awaiting v2",
    "Rate limited": counts.filter((c) => c.reason === "RATE_LIMIT").reduce((n, c) => n + c.n, 0),
    "Unique project opens": new Set(
      entries.filter((e) => isProjectPage(e.path)).map((e) => e.session + e.path),
    ).size,
    "Total project views": entries.filter(
      (e) => isProjectPage(e.path) && ["page", "start"].includes(e.kind),
    ).length,
    "Active seconds": eligible.reduce((n, s) => n + s.active, 0),
    "Idle seconds": eligible.reduce(
      (n, s) => n + Math.max(0, Math.floor((Date.parse(s.seen) - Date.parse(s.started)) / 1000) - s.active),
      0,
    ),
    "Session candidates": raw + sessions.reduce((n, s) => n + s.merges, 0),
    "Eligible sessions": new Set(entries.map((e) => e.session)).size,
    "Unique browsers": ids.size,
    "Returning browsers": [...ids.values()].filter((s) => s.size > 1).length,
    "Owner exclusions": [...reviewed.values()].filter(Boolean).length,
    "Possible owner": sessions.filter((s) => s.category === "Likely Owner").length,
    "Suspected automation": sessions.filter((s) => s.category === "Suspected automation").length,
    "Prevented duplicates": sessions.reduce((n, s) => n + s.duplicates, 0),
    "Merged sessions": sessions.reduce((n, s) => n + s.merges, 0),
    "Page views": entries.filter((e) => ["start", "page"].includes(e.kind)).length,
    Interactions: entries.reduce((n, e) => n + e.clicks.length, 0),
    "Unique actions": new Set(entries.flatMap((e) => e.clicks.map((c) => e.session + c))).size,
    "Contact conversions": new Set(
      entries.filter((e) => e.clicks.includes("Contact sent")).map((e) => e.session),
    ).size,
    Unfinished: active.length,
    "Due for finalisation": active.filter((s) => Date.parse(s.seen) <= Date.now() - 600000).length,
    "Pending mail": mail.filter(pending).length,
    "Unknown delivery": mail.filter((j) => j.status === "DELIVERY_UNKNOWN").length,
    "Mail failures": mail.filter((j) => j.status === "FAILED").length,
    "Pending Sheets": sheets.filter(pending).length,
    "Failed syncs": sheets.filter((j) => j.status === "FAILED").length,
    "Last sheet sync":
      sheets
        .map((j) => j.synced || "")
        .sort()
        .at(-1) || "None",
    "Registered devices": devices.length,
    ...Object.fromEntries(
      ["LINK_PREVIEW", "CONFIRMED_BOT", "MONITORING", "AUTOMATED_TEST"].map((k) => [
        k,
        counts.filter((c) => c.reason === k).reduce((n, c) => n + c.n, 0),
      ]),
    ),
  };
  const diagnostics = {
    "Verified owner": "Yes",
    "Browser excluded": registered ? "Yes" : "Session only",
    "Signed device cookie": device ? "Valid" : "Absent or expired",
    Consent: (await cookies()).get("ng_analytics")?.value || "Unset",
    Environment: process.env.VERCEL_ENV || "Local",
    "Custom analytics": "Off",
    Clarity: "Off",
    "Visitor mail": "Off",
    "Sheet export": "Off",
  };
  const audit = dry
    ? {
        aggregation: await aggregation,
        before: raw,
        after: metrics["Eligible sessions"],
        legacyRepeatedEvents: old.length - new Set(old.map((e) => e.event)).size,
        duplicateStarts:
          old.filter((e) => e.kind === "start").length -
          new Set(old.filter((e) => e.kind === "start").map((e) => e.session)).size,
        missingLegacySummaries: [...new Set(old.map((e) => e.session))].filter(
          (id) => !old.some((e) => e.session === id && e.kind === "summary"),
        ).length,
        invalidTimes: old.filter((e) => !Number.isFinite(Date.parse(e.at))).length,
        inflated: sessions.filter((s) => s.active > (Date.parse(s.seen) - Date.parse(s.started)) / 1000)
          .length,
        duplicateClaims: jobs.length - new Set(jobs.map((j) => j.session + j.kind)).size,
        sheets: checked ? {
          checkedVersions: sheets.filter(j => j.status === "SENT").length,
          missingOrStale: report.missingOrStale.length,
          duplicateRows: report.duplicates,
          ...(report.summary ? {
            indexedTotals: report.summary,
            missingIndex: report.missingIndex?.length,
            mismatches: report.mismatches?.length,
            duplicateIndexRows: report.duplicateIndexRows,
          } : {}),
        } : "Sheets audit unavailable",
        checkedAt: new Date().toISOString(),
      }
    : undefined;
  const list = new Map(
    old.map((e) => [
      e.session,
      {
        session: e.session,
        visitorId: e.visitor,
        at: e.at,
        label: e.trafficClass || "Legacy",
        excluded: !!reviewed.get(e.session),
      },
    ]),
  );
  for (const s of sessions)
    list.set(s.id, {
      session: s.id,
      visitorId: s.visitor,
      at: s.started,
      label:
        s.category +
        " · " +
        s.state +
        " · " +
        s.active +
        "s active · " +
        Math.floor((Date.parse(s.seen) - Date.parse(s.started)) / 1000) +
        "s elapsed",
      excluded: s.state === "EXCLUDED",
    });
  return Response.json(
    {
      metrics,
      delivery,
      diagnostics,
      audit,
      records: [...list.values()].sort((a, b) => b.at.localeCompare(a.at)),
      issues: jobs
        .filter((j) => j.error)
        .map((j) => [j.session.slice(0, 8), j.kind, j.status, j.attempts, j.error]),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
