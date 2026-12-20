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

function tierStyle(score: number) {
  if (score >= 81)
    return {
      color: "#34D399",
      bg: "#064E3B",
      border: "#059669",
      bar: "#10B981",
    };
  if (score >= 61)
    return {
      color: "#38BDF8",
      bg: "#0C4A6E",
      border: "#0284C7",
      bar: "#0EA5E9",
    };
  if (score >= 41)
    return {
      color: "#FBBF24",
      bg: "#451A03",
      border: "#D97706",
      bar: "#F59E0B",
    };
  if (score >= 21)
    return {
      color: "#A5B4FC",
      bg: "#1E1B4B",
      border: "#6366F1",
      bar: "#818CF8",
    };
  return { color: "#94A3B8", bg: "#1E293B", border: "#334155", bar: "#64748B" };
}

function meter(percent: number, color: string) {
  const width = Math.min(100, Math.max(0, percent));
  return `<table ${tbl} style="background:#2a3b54;border-radius:8px"><tr><td height="7" style="font-size:0;line-height:0">${width ? `<div style="background:${color};height:7px;width:${width}%;border-radius:8px">&nbsp;</div>` : ""}</td></tr></table>`;
}

const home = "https://nirmalya-portfolio.vercel.app";
const links = [
  ["View session log", SHEET_URL + "#gid=1675781588"],
  [
    "V2 dashboard",
    "https://docs.google.com/spreadsheets/d/1yLrMqfDpqmcPrzp6BfdQjsAuxv0jico1vygM7id2cx0/edit#gid=1689812711",
  ],
  ["Open Clarity", CLARITY_URL],
];
const names: Record<string, string> = {
  "/projects/structure-x": "StructureX",
  "/projects/pransetu": "PRANSETU",
  "/projects/vitalis": "Vitalis",
};
function pageName(path: string) {
  return names[path] || sectionName(path);
}
function pageLink(path: string) {
  const name = escapeHtml(pageName(path));
  return /^\/(?:projects(?:\/[\w-]+)?|achievements|research|recruiter|writing)?$/.test(
    path,
  )
    ? `<a href="${home + path}" style="color:#8adfff;text-decoration:none;display:block;padding:9px 0;font-weight:600">${name} &#8599;</a>`
    : name;
}
function actionLabel(action: string) {
  return action === "Resume"
    ? "Résumé preview"
    : action === "Download"
      ? "Download click"
      : action;
}
function block(title: string, body: string) {
  return `<tr><td class="pad" style="padding:22px 26px;border-top:1px solid #283950"><h2 style="font-size:17px;line-height:23px;color:#f4f8ff;margin:0 0 13px;letter-spacing:-.35px">${title}</h2>${body}</td></tr>`;
}

export function insightsEmail(
  entry: Entry,
  history: Entry[],
  visits: number,
  location?: EmailLocation,
) {
  const events = history.length ? history : [entry];
  const s = buildSessionSummary(entry, events, visits);
  const active = s.activeSeconds;
  const sections = s.sectionTotals;
  const stamp = ist(s.first.at);
  const title = visits > 1 ? "Returning visitor" : "New visitor";
  const views = events.filter((e) => e.kind === "page" || e.kind === "start");
  const routes = views.length ? views.map((e) => e.path) : s.paths;
  const numPages = routes.length;
  const tracked = events.filter(
    (e) => e.clicks.length || e.kind === "start" || e.kind === "page",
  );
  const focus = sections.length
    ? pageName(sections[0][0])
    : pageName(s.first.path);
  const actions = s.clicks.map(actionLabel);
  const summary = sections.length
    ? `${focus} accounted for ${fmtTime(sections[0][1])} of active time.`
    : "No active section time was recorded.";
  const detail = actions.includes("Contact sent")
    ? "A contact enquiry was submitted."
    : actions.includes("Download click")
      ? "The résumé download button was clicked."
      : actions.includes("Résumé preview")
        ? "The résumé was previewed."
        : s.depth >= 90 && active < 10
          ? "High scroll depth alone doesn’t show how much was read."
          : actions.length
            ? `Recorded ${actions.length} ${actions.length === 1 ? "action" : "actions"}.`
            : "No tracked clicks were recorded.";
  const theme = tierStyle(s.score);
  const source = s.first.source || entry.source || "Direct";
  const medium = s.first.medium || entry.medium;
  const fields = [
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
    [
      "Source",
      medium && medium.toLowerCase() !== source.toLowerCase()
        ? source + " · " + medium
        : source,
    ],
    ["Campaign", s.first.campaign || entry.campaign],
    ["Elapsed time", fmtTime(s.sessionDuration)],
    ["Browser ID", entry.visitor.slice(0, 8)],
  ].filter(([, value]) => value);
  const subject = `Portfolio · ${title} · ${fmtTime(active)} active · ${s.score}/100`;
  const preview = `Visit ${visits} · ${summary} ${detail}`;
  const text = [
    title + " · Visit " + visits,
    stamp,
    summary,
    detail,
    `${numPages} page ${numPages === 1 ? "view" : "views"} · ${s.depth}% max scroll · ${s.score}/100 (${s.tier})`,
    ...sections.map(([k, v]) => pageName(k) + " · " + fmtTime(v)),
    routes.map(pageName).join(" → "),
    actions.join(" · "),
    ...fields.map(([k, v]) => k + ": " + v),
    ...links.map(([label, url]) => label + ": " + url),
  ]
    .filter(Boolean)
    .join("\n");
  const stats = [
    ["Active time", fmtTime(active)],
    [numPages === 1 ? "Page view" : "Page views", numPages],
    ["Max scroll", s.depth + "%"],
  ]
    .map(
      ([k, v], i) =>
        `<td width="33%" align="center" style="padding:4px 0;${i ? "border-left:1px solid #354c69" : ""}"><div style="color:#fff;font-size:22px;font-weight:700;letter-spacing:-.6px">${v}</div><div style="font-size:12px;line-height:18px;color:#bdcfe4;margin-top:4px">${k}</div></td>`,
    )
    .join("");
  const distribution = sections.slice(0, 7);
  if (sections.length > 7)
    distribution.push([
      "Other sections",
      sections.slice(7).reduce((n, [, v]) => n + v, 0),
    ]);
  const bars = distribution
    .map(
      ([k, v], i) =>
        `<tr><td style="padding:0 0 7px;font-size:14px">${escapeHtml(pageName(k))}</td><td align="right" style="padding:0 0 7px;color:#e3f2ff;font-weight:bold;font-size:14px">${fmtTime(v)}</td></tr><tr><td colspan="2" style="padding-bottom:13px">${meter((v * 100) / active, ["#59e1ce", "#56bdff", "#ae9afa"][i % 3])}</td></tr>`,
    )
    .join("");
  const journey = (
    tracked.length > 8
      ? [...tracked.slice(0, 4), ...tracked.slice(-4)]
      : tracked
  )
    .map((e, i) => {
      const skip = tracked.length > 8 && i === 4;
      const elapsed = Math.max(
        0,
        Math.round((Date.parse(e.at) - Date.parse(s.first.at)) / 1000),
      );
      const page = e.kind === "start" || e.kind === "page";
      return `${skip ? `<tr><td colspan="2" style="color:#afc3dc;font-size:12px;padding:7px">… ${tracked.length - 8} intermediate events omitted</td></tr>` : ""}<tr><td width="64" style="font-family:${fontMono};font-size:12px;color:#9bb4d1">${i === 0 && page ? "Start" : "+" + fmtTime(elapsed)}</td><td style="font-size:14px;border-bottom:1px solid #26374e">${page ? pageLink(e.path) : ""}${e.clicks.length ? `<div style="color:#77e5d1;padding:8px 0">${escapeHtml(e.clicks.map(actionLabel).join(" · "))}</div>` : ""}</td></tr>`;
    })
    .join("");
  const button = (i: number) =>
    `<a href="${links[i][1]}" style="display:block;padding:14px 4px;border-radius:11px;font-weight:700;font-size:${i ? 13 : 15}px;text-align:center;text-decoration:none;background:${i ? "#203654" : "#64decf"};color:${i ? "#e2f3ff" : "#05262e"}">${links[i][0]} &#8599;</a>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><style>
 body{margin:0}table{border-spacing:0}td{overflow-wrap:anywhere;word-break:break-word}
 a:hover{filter:brightness(1.12);text-decoration:underline!important}
 @media(max-width:460px){.pad{padding:19px 16px!important}.edge{padding:6px!important}.title{font-size:25px!important}}
 </style></head><body style="background:#080f1c;margin:0;color:#deebf9;font-family:${fontSans}">
 <div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preview)}</div>
 <table ${tbl} bgcolor="#080f1c"><tr><td align="center" class="edge" style="padding:22px 10px">
 <table ${tbl} bgcolor="#101d30" style="max-width:570px;table-layout:fixed;border-radius:20px;border:1px solid #2a415e;overflow:hidden;text-align:left;color:#deebf9;font-family:${fontSans}">
 <tr><td class="pad" style="background-color:#132e50;background-image:linear-gradient(117deg,#183963,#0b253e 85%);padding:24px 26px;border-radius:19px 19px 0 0">
 <table ${tbl}><tr><td width="42"><div style="background:#70e6d7;color:#0d2537;width:33px;line-height:33px;text-align:center;border-radius:10px;font-weight:800;font-size:14px">NG</div></td><td style="font-size:11px;font-weight:700;letter-spacing:1.3px;color:#b5e6fb">PORTFOLIO INSIGHTS</td><td align="right" style="font-size:12px;color:#8af1dd;font-weight:bold">Visit ${visits}</td></tr></table>
 <h1 class="title" style="margin:24px 0 6px;font-size:31px;line-height:1.15;color:#fff;letter-spacing:-.8px">${title}</h1>
 <div style="color:#c4d5ec;font-size:13px">${escapeHtml(stamp)}</div>
 <div style="height:22px"></div><table ${tbl} style="table-layout:fixed"><tr>${stats}</tr></table></td></tr>
 <tr><td class="pad" style="padding:22px 26px">
 <table ${tbl}><tr><td style="font-size:15px;font-weight:700">Interest score</td><td align="right" style="font-size:12px;font-weight:700;color:${theme.color}">${escapeHtml(s.tier)}</td></tr></table>
 <div style="font-size:29px;font-weight:750;color:white;margin:6px 0 10px">${s.score}<span style="font-size:16px;color:#a6bdd7"> / 100</span></div>
 ${meter(s.score, theme.bar)}
 <div style="margin:16px 0 18px;font-size:14px;color:#c8dbef;line-height:1.55">${escapeHtml(summary)} ${escapeHtml(detail)}</div>
 ${button(0)}</td></tr>
 ${bars ? block("Time by section", `<table ${tbl}>${bars}</table><div style="font-size:12px;color:#9fb8d3">Share of ${fmtTime(active)} active time</div>`) : ""}
 ${journey ? block("Visit journey", `<table ${tbl}>${journey}</table>`) : ""}
 ${block("Visit details", `<table ${tbl} style="table-layout:fixed">${fields.map(([k, v]) => `<tr><td width="40%" valign="top" style="padding:7px 4px 7px 0;color:#a9bfd7;font-size:13px">${k}</td><td align="right" style="padding:7px 0;color:#f1f7ff;font-size:13px;font-weight:600">${escapeHtml(v)}</td></tr>`).join("")}</table>`)}
 <tr><td class="pad" style="padding:18px 26px 22px;border-top:1px solid #283950"><table ${tbl}><tr><td width="49%">${button(1)}</td><td width="2%"></td><td width="49%">${button(2)}</td></tr></table>
 <div style="font-size:12px;line-height:18px;color:#a1bad3;margin-top:13px;text-align:center">V2 shows the last reporting snapshot.</div></td></tr>
 </table></td></tr></table></body></html>`;
  return { subject, text, html };
}
