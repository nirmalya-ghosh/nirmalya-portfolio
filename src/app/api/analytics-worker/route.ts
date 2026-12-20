import { all, db, type Job } from "@/lib/analytics-db";
import { deliver, verifyReportMail } from "@/lib/analytics-delivery";
import { sheetAudit } from "@/lib/sheets-sync";
export const maxDuration = 60;
export async function POST(req: Request) {
  if (process.env.VERCEL_ENV !== "production") return new Response(null, { status: 403 });
  const key = process.env.ANALYTICS_WORKER_SECRET?.trim();
  const trusted = key && req.headers.get("authorization") === "Bearer " + key;
  if (!trusted) {
    const ticket = req.headers.get("x-worker-ticket");
    if (!ticket || !/^[0-9a-f]{32}$/.test(ticket) ||
        !(await db<boolean>("rpc/ng_consume_ticket", { candidate: ticket })))
      return new Response(null, { status: 403 });
  }
  const mode = new URL(req.url).searchParams.get("mode");
  if (trusted && (mode === "verify" || mode === "test")) {
    const ok = await verifyReportMail(mode === "test").catch(() => false);
    return Response.json({ mode, ok }, { status: ok ? 200 : 502 });
  }
  await db("rpc/ng_tick", {});
  const start = Date.now();
  let processed = 0;
  while (Date.now() - start < 22000 && processed < 40) {
    const jobs = await db<Job[]>("rpc/ng_claim", {});
    if (!jobs.length) break;
    await Promise.all(jobs.map(deliver));
    processed += jobs.length;
  }
  if (process.env.SHEETS_PROTOCOL === "2" && Date.now() - start < 18000) {
    const day = new Date().toISOString().slice(0, 10);
    const previous = await db<object[]>("ng_counts?day=eq." + day + "&reason=eq.RECONCILED");
    if (!previous.length) {
      const synced = await all<{ session: string; version: number }>(
        "ng_jobs?kind=eq.sheet&status=eq.SENT&select=session,version&order=session",
      );
      const report = await sheetAudit(synced.map((j) => ({ id: j.session, version: j.version })));
      if (Array.isArray(report?.missingOrStale)) {
        const stale = new Set(report.missingOrStale);
        const repair = synced.filter((j) => stale.has(j.session)).slice(0, 40);
        await Promise.all(
          repair.map((j) =>
            db(
              "ng_jobs?session=eq." +
                j.session +
                "&kind=eq.sheet&version=eq." +
                j.version +
                "&status=eq.SENT",
              { status: "PENDING", due: new Date().toISOString() },
              "PATCH",
            ),
          ),
        );
        await db("rpc/ng_count", { reason_key: "RECONCILED" });
      }
    }
  }
  return Response.json({ processed });
}
