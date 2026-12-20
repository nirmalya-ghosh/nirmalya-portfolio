import nodemailer from "nodemailer";
import { all, db, history, type Job, type Session } from "@/lib/analytics-db";
import { buildSessionSummary, countPageViews, istDate } from "@/lib/insights";
import { insightsEmail, type DailyTraffic } from "@/lib/insights-email";
import { syncSessionToSheet } from "@/lib/sheets-sync";

export async function flushSessionSheet(session: string) {
  try {
    // If another page was opened mid-write, catch up once. Retries belong to the worker.
    for (let pass = 0; pass < 2; pass++) {
      const [job] = await db<Job[]>("rpc/ng_page_sheet", { sid: session });
      if (!job) break;
      await deliver(job);
    }
  } catch {
    console.warn("Session sheet update deferred to scheduled worker");
  }
}

export async function dailyTraffic(date: string): Promise<DailyTraffic | undefined> {
  // Context is optional. Never delay the notification indefinitely for an aggregate.
  const signal = AbortSignal.timeout(2800);
  try {
    return await db<DailyTraffic>("rpc/ng_daily_traffic", { ist_day: date }, "POST", signal);
  } catch (err) {
    if (!(err instanceof Error) || err.message !== "Analytics storage 404") return;
  }
  // Older databases do not have the aggregate function yet.
  const start = Date.parse(date + "T00:00:00+05:30");
  const bound = (time: number) => encodeURIComponent(new Date(time).toISOString());
  try {
    const rows = await all<Pick<Session, "visitor" | "history">>(
      "ng_sessions?select=visitor,history&category=eq.Visitor&state=neq.EXCLUDED&order=id" +
      "&started=gte." + bound(start) + "&started=lt." + bound(start + 86400000),
      signal,
    );
    return {
      date, visits: rows.length, uniqueBrowsers: new Set(rows.map(row => row.visitor)).size,
      pageViews: rows.reduce((sum, row) => sum + countPageViews(row.history), 0),
    };
  } catch {
    return;
  }
}

const conversionActions = new Set(["Download", "Resume", "Contact sent", "Email", "Copy email", "Phone"]);

export async function deliver(job: Job) {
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
    const [visits, daily] = await Promise.all([
      excluded ? 0 : all<{ id: string }>(
        "ng_sessions?select=id&visitor=eq." +
          s.visitor +
          "&category=eq.Visitor&state=neq.EXCLUDED&order=id&started=lte." +
          encodeURIComponent(s.started),
      ).then(rows => rows.length),
      sheet || excluded ? undefined : dailyTraffic(istDate(s.started)),
    ]);
    if (!(await db<Job[]>("ng_jobs?" + filter)).length) return;
    if (sheet) {
      const summary = excluded ? undefined : buildSessionSummary(last, entries, visits);
      const row = summary?.sheetRow ?? [s.id, ...Array(47).fill(""), "Excluded"];
      const details = !summary
        ? { excluded: true }
        : {
            visitor: s.visitor,
            day: s.started.slice(0, 10), // Existing Session Index column C is UTC.
            istDay: istDate(s.started),
            projects: summary.projectSlugs,
            conversions: entries.flatMap(e => {
              const actions = e.clicks.filter(c => conversionActions.has(c));
              return actions.length ? [[e.event, actions.join(", ")]] : [];
            }),
          };
      if (!(await syncSessionToSheet(s.id, row, s.version, details))) throw Error();
      await patch(
        { status: "SENT", synced: new Date().toISOString(), error: null },
        "&version=eq." + s.version,
      );
    } else {
      if (excluded || s.state !== "FINALISED" || job.version !== s.version)
        return patch({ status: "CANCELLED" });
      const { mail, user, to } = reportTransport();
      const content = insightsEmail(last, entries, visits, undefined, daily);
      sending = true;
      const receipt = await mail.sendMail({
        from: user,
        to,
        messageId: "<visit-" + s.id + "@nirmalya-portfolio.vercel.app>",
        ...content,
      });
      if (!receipt.accepted.length) {
        sending = false;
        throw Error("Recipient rejected");
      }
      await patch({ status: "SENT", synced: new Date().toISOString(), error: null });
    }
  } catch (err) {
    const uncertain =
      sending && !Number.isInteger((err as { responseCode?: number }).responseCode) &&
      !["EAUTH", "EDNS", "ECONNECTION", "EENVELOPE"].includes((err as { code?: string }).code || "");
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

function reportTransport() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) throw Error("Missing mail configuration");
  const mail = nodemailer.createTransport({
    service: "gmail", auth: { user, pass },
    connectionTimeout: 8000, greetingTimeout: 6000, socketTimeout: 12000,
  });
  return { mail, user, to: process.env.OWNER_EMAIL?.trim() || user };
}

export async function verifyReportMail(test: boolean) {
  const { mail, to, user } = reportTransport();
  if (to.toLowerCase() !== "nirmalyaghosh2127@gmail.com") throw Error("Check destination");
  if (!test) return mail.verify();
  const now = Date.now();
  const example = {
    visitor: "sample00", session: "sample-session", event: "sample", kind: "start" as const,
    path: "/", source: "Delivery test", campaign: "", depth: 0, times: {}, clicks: [],
    at: new Date(now - 89000).toISOString(), country: "", device: "Example", browser: "Example",
  };
  const project = { ...example, event: "sample-page", kind: "page" as const,
    path: "/projects/structure-x", at: new Date(now - 51000).toISOString(), depth: 72 };
  const last = { ...project, event: "sample-action", kind: "activity" as const,
    at: new Date(now).toISOString(), depth: 93, clicks: ["Resume", "Download"],
    times: { hero: 12, "selected-work": 22, "/projects/structure-x": 49 } };
  const content = insightsEmail(last, [example, project, last], 2, undefined,
    { date: istDate(example.at), visits: 14, uniqueBrowsers: 11, pageViews: 35 });
  const notice = "Delivery test only. All details below are simulated.";
  const receipt = await mail.sendMail({
    from: user, to, subject: "[TEST] Portfolio insights upgrade · simulated visit",
    text: notice + "\n" + content.text,
    html: content.html.replace(/<body[^>]*>/i, '$&<p style="padding:16px;background:#fff;color:#123">' + notice + '</p>'),
  });
  return receipt.accepted.length === 1;
}
