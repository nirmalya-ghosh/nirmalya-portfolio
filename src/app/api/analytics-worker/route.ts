import nodemailer from "nodemailer";
import { all, db, history, type Job, type Session } from "@/lib/analytics-db";
import { buildSessionSummary } from "@/lib/insights";
import { insightsEmail } from "@/lib/insights-email";
import { sheetAudit, syncSessionToSheet } from "@/lib/sheets-sync";
export const maxDuration = 60;
async function deliver(job: Job) {
  const filter =
    "session=eq." + job.session + "&kind=eq." + job.kind + "&token=eq." + job.token + "&status=eq.CLAIMED";
  const patch = (values: object, where = "") => db("ng_jobs?" + filter + where, values, "PATCH");
  const sheet = job.kind === "sheet";
  let sending = false;
  try {
    const [s] = await db<Session[]>("ng_sessions?id=eq." + job.session);
    if (!s) throw Error();
    const excluded = s.state === "EXCLUDED" || s.category !== "Visitor";
    const entries = history(s);
    const last = entries.at(-1)!;
    const visits = (
      await db<{ id: string }[]>(
        "ng_sessions?select=id&visitor=eq." +
          s.visitor +
          "&category=eq.Visitor&state=neq.EXCLUDED&started=lte." +
          encodeURIComponent(s.started),
      )
    ).length;
    if (!(await db<Job[]>("ng_jobs?" + filter)).length) return;
    if (sheet) {
      const row = excluded
        ? [s.id, ...Array(47).fill(""), "Excluded"]
        : buildSessionSummary(last, entries, visits).sheetRow;
      const details = excluded
        ? { excluded: true }
        : {
            visitor: s.visitor,
            day: s.started.slice(0, 10),
            projects: [...new Set(entries.filter((e) => e.path.startsWith("/projects/")).map((e) => e.path))],
            conversions: entries
              .filter((e) =>
                e.clicks.some((c) => ["Download", "Resume", "Contact sent", "Email"].includes(c)),
              )
              .map((e) => [e.event, e.clicks.join(", ")]),
          };
      if (!(await syncSessionToSheet(s.id, row, s.version, details))) throw Error();
      await patch(
        { status: "SENT", synced: new Date().toISOString(), error: null },
        "&version=eq." + s.version,
      );
    } else {
      if (excluded || s.state !== "FINALISED" || job.version !== s.version)
        return patch({ status: "CANCELLED" });
      const user = process.env.GMAIL_USER,
        pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
      if (!user || !pass) throw Error();
      const mail = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
        connectionTimeout: 8000,
        greetingTimeout: 6000,
        socketTimeout: 12000,
      });
      const content = insightsEmail(last, entries, visits);
      sending = true;
      await mail.sendMail({
        from: user,
        to: process.env.OWNER_EMAIL || user,
        messageId: "<visit-" + s.id + "@nirmalya-portfolio.vercel.app>",
        ...content,
      });
      await patch({ status: "SENT", synced: new Date().toISOString(), error: null });
    }
  } catch (err) {
    const uncertain =
      sending && !["EAUTH", "EDNS", "ECONNECTION"].includes((err as { code?: string }).code || "");
    await patch(
      {
        status: uncertain ? "DELIVERY_UNKNOWN" : job.attempts >= 8 ? "FAILED" : "RETRY_PENDING",
        due: new Date(Date.now() + Math.min(3600000, 60000 * 2 ** job.attempts)).toISOString(),
        error: uncertain ? "Check SMTP delivery manually" : "Provider unavailable",
      },
      sheet ? "&version=eq." + job.version : "",
    );
  } finally {
    if (sheet)
      await patch({ status: "PENDING", due: new Date().toISOString() }, "&version=neq." + job.version);
  }
}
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
