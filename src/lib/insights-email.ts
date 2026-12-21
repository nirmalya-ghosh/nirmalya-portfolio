import {
  buildSessionSummary,
  countryName,
  duration,
  ist,
  type EmailLocation,
  type Entry,
} from "./insights";

const SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1KS86mqKoQDoF0pAEnfqQvZ-Jr_mNh-SdGfQO2sAUuVw/edit";
const CLARITY_URL = "https://clarity.microsoft.com";

const tbl =
  'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
const fontSans =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const fontMono = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sectionName(key: string) {
  if (key === "/") return "Home";
  if (key === "hero") return "Introduction";
  if (key === "selected-work") return "Selected Work";
  if (key === "journey") return "Engineering Journey";
  if (key === "process") return "How I Build";
  if (key === "skills") return "Skills";
  if (key === "projects") return "Projects";
  if (key === "internships") return "Internships";
  if (key === "certifications") return "Certifications";
  if (key === "contact") return "Contact";
  if (key === "proof") return "Proof & Awards";
  const label = key.replace(/^\//, "").replace(/\//g, " / ").replace(/-/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function fmtTime(seconds: number) {
  return seconds < 60 ? `${seconds}s` : duration(seconds);
}

function meter(percent: number, color: string) {
  const width = Math.min(100, Math.max(0, percent));
  return `<table ${tbl} style="background:#2a3b54;border-radius:8px"><tr><td height="7" style="font-size:0;line-height:0">${width ? `<div style="background:${color};height:7px;width:${width}%;border-radius:8px">&nbsp;</div>` : ""}</td></tr></table>`;
}

const projectNames = new Map([
  ["/projects/structure-x", "StructureX"],
  ["/projects/pransetu", "PRANSETU"],
  ["/projects/vitalis", "Vitalis"],
  ["/projects/aws_glitch", "AWS GLITCH"],
  ["/projects/sentinel-swarm", "Sentinel Swarm"],
  ["/projects/astra-x", "ASTRA-X"],
  ["/projects/aadhaarinsight-pro", "AadhaarInsight Pro"],
]);

function pageName(path: string) {
  if (path === "/projects/stories") return "Project stories";
  if (path === "/recruiter") return "Recruiter overview";
  return projectNames.get(path) || sectionName(path);
}

function pageLink(path: string) {
  const name = escapeHtml(pageName(path));
  return /^\/(?:projects(?:\/[\w-]{1,100})?|achievements|research|recruiter|writing)?$/.test(
    path,
  )
    ? `<a href="https://nirmalya-portfolio.vercel.app${path}" style="color:#8adfff;text-decoration:none;font-weight:600">${name} &#8599;</a>`
    : name;
}

// Only fixed, observed event labels can become email subjects. A click never
// establishes that a file was saved or that a message reached an inbox.
const actionHeadlines = new Map([
  ["Contact sent", "Contact form submitted"],
  ["Email", "Email link clicked"],
  ["Copy email", "Email address copied"],
  ["Phone", "Phone link clicked"],
  ["Download", "Download button clicked"],
  ["Resume", "Résumé preview opened"],
  ["Contact opened", "Contact form opened"],
  ["Live demo", "Live demo link clicked"],
  ["GitHub", "GitHub link clicked"],
  ["LinkedIn", "LinkedIn link clicked"],
  ["Assistant", "Portfolio assistant opened"],
  ["Case study", "Case study link clicked"],
]);

function actionLabel(action: string) {
  if (action === "Resume") return "Résumé preview";
  if (action === "Download") return "Download click";
  if (action === "Email") return "Email link";
  if (action === "Contact sent") return "Contact form submitted";
  return action;
}

function countLabel(n: number, singular: string) {
  return n + " " + singular + (n === 1 ? "" : "s");
}

function block(title: string, body: string) {
  return `<tr><td class="pad" style="padding:20px 24px;border-top:1px solid #283950"><h2 style="font-size:17px;line-height:23px;color:#f4f8ff;margin:0 0 12px;letter-spacing:-.35px">${title}</h2>${body}</td></tr>`;
}

function metrics(values: [string, string][], accent = "#fff") {
  const cells = values.map(
    ([label, value], i) =>
      `<td width="33%" align="center" valign="top" style="padding:2px;${i ? "border-left:1px solid #354c69" : ""}"><div style="color:${accent};font-size:${value.length > 7 ? 16 : 21}px;font-weight:700;line-height:26px;letter-spacing:-.5px">${value}</div><div style="font-size:12px;line-height:16px;color:#c5d7ea;margin-top:3px">${label}</div></td>`,
  );
  return `<table ${tbl} style="table-layout:fixed"><tr>${cells.join("")}</tr></table>`;
}

export type DailyTraffic = {
  date: string; // YYYY-MM-DD, IST
  visits: number;
  uniqueBrowsers: number;
  pageViews: number;
};

function trafficSummary(daily?: DailyTraffic) {
  if (!daily || !/^\d{4}-\d{2}-\d{2}$/.test(daily.date)) return;
  const day = new Date(daily.date + "T00:00:00Z");
  const counts = [daily.visits, daily.uniqueBrowsers, daily.pageViews];
  if (
    !Number.isFinite(day.getTime()) ||
    day.toISOString().slice(0, 10) !== daily.date ||
    !counts.every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    return;
  const date = day.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
  });
  const [visits, browsers, views] = counts.map((n) =>
    n.toLocaleString("en-IN"),
  );
  return {
    title: "Portfolio traffic · " + date + " IST",
    text: [
      date + " IST",
      countLabel(daily.visits, "visit"),
      countLabel(daily.uniqueBrowsers, "unique browser"),
      countLabel(daily.pageViews, "page view"),
    ].join(" \u00b7 "),
    html: metrics(
      [
        ["Visits", visits],
        ["Unique browsers", browsers],
        ["Page views", views],
      ],
      "#78e6d5",
    ),
  };
}

export function insightsEmail(
  entry: Entry,
  history: Entry[],
  visits: number,
  location?: EmailLocation,
  daily?: DailyTraffic,
) {
  const events = history.length ? history : [entry];
  const s = buildSessionSummary(entry, events, visits);
  const stamp = ist(s.first.at);
  const active = fmtTime(s.activeSeconds);
  const status =
    visits > 1 ? `Returning browser · Visit ${visits}` : "First recorded visit";
  const pages = events.filter((e) => e.kind === "page" || e.kind === "start");
  const paths = new Set(pages.map((e) => e.path));
  const projects = [...paths].filter((path) => projectNames.has(path));
  const tracked = events.filter(
    (e) => e.kind === "start" || e.kind === "page" || e.clicks.length,
  );
  const counts = new Map<string, number>();
  for (const click of s.clicks) counts.set(click, (counts.get(click) || 0) + 1);
  const actions = [...counts].map(
    ([action, n]) => actionLabel(action) + (n > 1 ? ` ×${n}` : ""),
  );
  const headline =
    [...actionHeadlines].find(([key]) => counts.has(key))?.[1] ||
    (projects.length > 1
      ? `${projects.length} case studies viewed`
      : projects.length === 1
        ? `${pageName(projects[0])} viewed`
        : visits > 1
          ? "Returning visit"
          : "New visit");
  const traffic = trafficSummary(daily);
  const [focus] = s.sectionTotals;
  const share = (seconds: number) =>
    Math.round((seconds * 100) / s.activeSeconds);
  const summary = focus
    ? `${pageName(focus[0])} accounted for ${fmtTime(focus[1])} of active time (${share(focus[1])}%).`
    : "No active section time was recorded.";
  const detail = counts.has("Contact sent")
    ? "Check the separate contact notification for the message."
    : counts.has("Contact opened")
      ? "No form submission was recorded during this visit."
      : counts.has("Download")
        ? "The click was recorded. Download completion is unknown."
        : s.depth >= 90 && s.activeSeconds < 10
          ? "A deep scroll alone doesn’t show how much was read."
          : "";
  const source = s.first.source || entry.source || "Direct";
  const medium = s.first.medium || entry.medium;
  const fields = [
    [
      "Source",
      medium && medium.toLowerCase() !== source.toLowerCase()
        ? source + " · " + medium
        : source,
    ],
    ["Campaign", s.first.campaign || entry.campaign],
    [
      "Approx. location",
      [
        location?.city || entry.city,
        location?.region || entry.region,
        countryName(entry.country),
      ]
        .filter(Boolean)
        .join(", "),
    ],
    ["Device", [entry.device, entry.os].filter(Boolean).join(" · ")],
    [
      "Browser",
      [entry.browser, entry.browserVersion].filter(Boolean).join(" "),
    ],
    ["Elapsed time", fmtTime(s.sessionDuration)],
    ["Browser ID", entry.visitor.slice(0, 8)],
    ["Session ID", entry.session.slice(0, 8)],
  ].filter(([, value]) => value);
  const routeStats = [
    countLabel(paths.size, "distinct page"),
    pages.length > paths.size &&
      countLabel(pages.length - paths.size, "repeat view"),
    countLabel(s.clicks.length, "action"),
  ]
    .filter(Boolean)
    .join(" · ");
  const preview = `${status} · ${active} active · ${countLabel(pages.length, "view")} · ${summary}`;
  const subject = `Portfolio · ${headline} · ${active} active`;
  const scoreNote =
    "The score reflects activity, scroll depth and return visits. It cannot identify a recruiter.";
  const privacy =
    "Browser IDs can reset or be shared. Times and locations are estimates.";

  // Bound both versions for long sessions. Keep every action count, even if the
  // corresponding event is in the omitted middle of the journey.
  const stops =
    tracked.length > 8
      ? [...tracked.slice(0, 4), ...tracked.slice(-4)]
      : tracked;
  const journeyText: string[] = [];
  const journey = stops
    .map((e, i) => {
      const skipped =
        tracked.length > 8 && i === 4
          ? `${countLabel(tracked.length - 8, "intermediate event")} omitted`
          : "";
      if (skipped) journeyText.push(skipped);
      const elapsed = Math.max(
        0,
        Math.round((Date.parse(e.at) - Date.parse(s.first.at)) / 1000),
      );
      const time = i === 0 && !elapsed ? "Start" : "+" + fmtTime(elapsed);
      const clicks = e.clicks.map(actionLabel).join(" · ");
      journeyText.push(
        [time, pageName(e.path), clicks].filter(Boolean).join(" · "),
      );
      return `${skipped ? `<tr><td colspan="2" style="color:#afc3dc;font-size:12px;padding:7px 0">… ${skipped}</td></tr>` : ""}<tr><td width="68" style="font-family:${fontMono};font-size:12px;color:#a9c2df">${time}</td><td style="font-size:14px;padding:9px 0;border-bottom:1px solid #26374e">${pageLink(e.path)}${clicks ? `<div style="color:#77e5d1;margin-top:4px">${escapeHtml(clicks)}</div>` : ""}</td></tr>`;
    })
    .join("");
  const distribution = s.sectionTotals.slice(0, 6);
  if (s.sectionTotals.length > 6) {
    distribution.push([
      "Other sections",
      s.sectionTotals.slice(6).reduce((n, [, v]) => n + v, 0),
    ]);
  }
  const bars = distribution
    .map(
      ([k, v], i) =>
        `<tr><td style="padding:0 0 7px;font-size:14px">${escapeHtml(pageName(k))}</td><td align="right" style="padding:0 0 7px;color:#e3f2ff;font-weight:bold;font-size:13px">${fmtTime(v)} · ${share(v)}%</td></tr><tr><td colspan="2" style="padding-bottom:12px">${meter((v * 100) / s.activeSeconds, ["#59e1ce", "#56bdff", "#ae9afa"][i % 3])}</td></tr>`,
    )
    .join("");
  const text = [
    headline,
    status + " · " + stamp,
    `${active} active · ${countLabel(pages.length, "page view")} · ${s.depth}% max scroll`,
    summary,
    detail,
    traffic?.text,
    "View session log · " + SHEET_URL + "#gid=1675781588",
    routeStats,
    actions.join(" · "),
    ...journeyText,
    ...distribution.map(
      ([k, v]) => pageName(k) + " · " + fmtTime(v) + " · " + share(v) + "%",
    ),
    `Activity score · ${s.score}/100`,
    scoreNote,
    ...fields.map(([k, v]) => k + " · " + v),
    "Owner access · https://nirmalya-portfolio.vercel.app/owner",
    "Open Clarity · " + CLARITY_URL,
    privacy,
  ]
    .filter(Boolean)
    .join("\n");

  const stats = metrics([
    ["Active time", active],
    ["Page views", String(pages.length)],
    ["Max scroll", s.depth + "%"],
  ]);
  const actionList = actions
    .map(
      (label) =>
        `<span style="display:inline-block;background:#153953;color:#a2e4ff;border-radius:7px;padding:5px 8px;font-size:12px;font-weight:600;margin:8px 5px 0 0">${escapeHtml(label)}</span>`,
    )
    .join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><style>
 body{margin:0}table{border-spacing:0}td{overflow-wrap:anywhere;word-break:break-word}
 a:hover{text-decoration:underline!important}
 @media(max-width:460px){.pad{padding:18px 16px!important}.edge{padding:6px!important}.title{font-size:25px!important}}
 </style></head><body style="background:#080f1c;margin:0;color:#deebf9;font-family:${fontSans}">
 <div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preview)}</div>
 <table ${tbl} bgcolor="#080f1c"><tr><td align="center" class="edge" style="padding:22px 10px">
 <table ${tbl} bgcolor="#101d30" style="max-width:570px;table-layout:fixed;border-radius:20px;border:1px solid #2a415e;overflow:hidden;text-align:left;color:#deebf9;font-family:${fontSans}">
 <tr><td class="pad" style="background-color:#132e50;background-image:linear-gradient(117deg,#183963,#0b253e 85%);padding:24px;border-radius:19px 19px 0 0">
 <table ${tbl}><tr><td width="42"><div style="background:#70e6d7;color:#0d2537;width:33px;line-height:33px;text-align:center;border-radius:10px;font-weight:800;font-size:14px">NG</div></td><td style="font-size:11px;font-weight:700;letter-spacing:1.3px;color:#b5e6fb">PORTFOLIO INSIGHTS</td></tr></table>
 <h1 class="title" style="margin:18px 0 6px;font-size:29px;line-height:1.15;color:#fff;letter-spacing:-.8px">${escapeHtml(headline)}</h1>
 <div style="font-size:14px;color:#8af1dd;font-weight:bold">${escapeHtml(status)}</div>
 <div style="margin:5px 0 19px;color:#c4d5ec;font-size:13px">${escapeHtml(stamp)}</div>
 ${stats}
 <div style="margin:18px 0 0;font-size:14px;color:#deebf9;line-height:1.55">${escapeHtml(summary)} ${escapeHtml(detail)}</div></td></tr>
 <tr><td class="pad" style="padding:20px 24px;background:#102639">
 ${traffic ? `<h2 style="font-size:15px;line-height:21px;color:#deebf9;margin:0 0 12px">${traffic.title}</h2>${traffic.html}<div style="height:18px"></div>` : ""}
 <a href="${SHEET_URL}#gid=1675781588" style="display:block;padding:14px 4px;border-radius:11px;font-weight:700;font-size:14px;text-align:center;text-decoration:none;background:#64decf;color:#05262e">View session log in Sheets &#8599;</a></td></tr>
 ${journey ? block("Visit journey", `<div style="font-size:13px;color:#adc7df">${routeStats}</div>${actionList}<table ${tbl} style="margin-top:6px;table-layout:fixed">${journey}</table>`) : ""}
 ${bars ? block("Time by section", `<table ${tbl}>${bars}</table><div style="font-size:12px;color:#9fb8d3">Share of ${active} active time</div>`) : ""}
 ${block("Activity score · " + s.score + "/100", meter(s.score, "#59e1ce") + `<div style="font-size:13px;color:#adc7df;margin-top:9px;line-height:1.5">${scoreNote}</div>`)}
 ${block("Visit details", `<table ${tbl} style="table-layout:fixed">${fields.map(([k, v]) => `<tr><td width="40%" valign="top" style="padding:7px 4px 7px 0;color:#a9bfd7;font-size:13px">${k}</td><td align="right" style="padding:7px 0;color:#f1f7ff;font-size:13px;font-weight:600">${escapeHtml(v)}</td></tr>`).join("")}</table>`)}
 <tr><td class="pad" style="padding:16px 24px;border-top:1px solid #283950;text-align:center;font-size:13px">
 <a style="display:inline-block;padding:12px;color:#91daff" href="https://nirmalya-portfolio.vercel.app/owner">Owner access &#8599;</a>
 <a style="display:inline-block;padding:12px;color:#91daff" href="${CLARITY_URL}">Open Clarity &#8599;</a>
 <div style="font-size:12px;line-height:18px;color:#a1bad3;margin-top:8px">${privacy}</div></td></tr>
 </table></td></tr></table></body></html>`;
  return { subject, text, html };
}
