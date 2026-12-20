import nodemailer from "nodemailer";
import { db, history, type Job, type Session } from "@/lib/analytics-db";
import { buildSessionSummary } from "@/lib/insights";
import { insightsEmail } from "@/lib/insights-email";
import { syncSessionToSheet } from "@/lib/sheets-sync";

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
      const { mail, user, to } = reportTransport();
      const content = insightsEmail(last, entries, visits);
      sending = true;
      const receipt = await mail.sendMail({
        from: user,
        to,
        messageId: "<visit-" + s.id + "@nirmalya-portfolio.vercel.app>",
        ...content,
      });
      if (!receipt.accepted.length) throw Error("Recipient rejected");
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
  const example = {
    visitor: "sample00", session: "sample-session", event: "sample", kind: "start" as const,
    path: "/", source: "Delivery test", campaign: "", depth: 0, times: {}, clicks: [],
    at: new Date().toISOString(), country: "", device: "Example", browser: "Example",
  };
  const content = insightsEmail(example, [example], 1);
  const notice = "Delivery test only. All details below are simulated.";
  const receipt = await mail.sendMail({
    from: user, to, subject: "[TEST] Portfolio report delivery check",
    text: notice + "\n" + content.text,
    html: content.html.replace(/<body[^>]*>/i, '$&<p style="padding:16px;background:#fff;color:#123">' + notice + '</p>'),
  });
  return receipt.accepted.length === 1;
}
