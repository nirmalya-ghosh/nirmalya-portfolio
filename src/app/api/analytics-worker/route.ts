import { all, db, type Job } from "@/lib/analytics-db";
import { deliver } from "@/lib/analytics-delivery";
import { sheetAudit } from "@/lib/sheets-sync";
export const maxDuration = 60;
export async function POST(req: Request) {
  if (
    process.env.VERCEL_ENV !== "production" ||
    !process.env.ANALYTICS_WORKER_SECRET ||
    req.headers.get("authorization") !== "Bearer " + process.env.ANALYTICS_WORKER_SECRET.trim()
  )
    return new Response(null, { status: 403 });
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
