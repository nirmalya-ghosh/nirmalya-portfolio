import {
  buildSessionSummary,
  countryName,
  duration,
  ist,
  type EmailLocation,
  type Entry,
} from "./insights";

const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
const heading = "font-size:16px;font-weight:700;color:#132742;margin:0 0 12px";
const divider = "border-top:1px solid #dee6ef;padding:18px";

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
  if (key === "selected-work") return "Selected work";
  if (key === "journey") return "Engineering journey";
  if (key === "process") return "How I work";
  const label = key.replace(/^\//, "").replace(/\//g, " / ").replace(/-/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function time(seconds: number) {
  return seconds < 60 ? seconds + "s" : duration(seconds);
}

function sectionRow(name: string, seconds: number, longest: number) {
  const width = Math.max(1, Math.round((100 * seconds) / longest));
  return `<tr>
    <td style="padding:5px 8px 5px 0;width:44%;font-size:13px;overflow-wrap:anywhere">${escapeHtml(sectionName(name))}</td>
    <td><table ${table} style="background:#e6edf5;border-radius:6px"><tr>
      <td width="${width}%" height="7" style="background:#117f82;border-radius:6px;font-size:1px;line-height:7px">&nbsp;</td>
      ${width < 100 ? "<td></td>" : ""}
    </tr></table></td>
    <td align="right" style="width:1%;padding-left:10px;white-space:nowrap;font-size:13px;font-weight:bold">${time(seconds)}</td>
  </tr>`;
}

export function insightsEmail(entry: Entry, history: Entry[], visits: number, location?: EmailLocation) {
  const position = location?.position;
  const coordinates = position
    ? position.latitude.toFixed(6) + ", " + position.longitude.toFixed(6)
    : "";
  const map = coordinates
    ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(coordinates)
    : "";
  const summary = buildSessionSummary(entry, history, visits, location);
  const sections = summary.sectionTotals;
  const active = summary.activeSeconds;
  const depth = summary.depth;
  const clicks = summary.clicks;
  const paths = summary.paths;
  const visitor = entry.visitor.slice(0, 8);
  const title = visits > 1 ? "Returning visitor summary" : "New visit summary";
  const stamp = ist(entry.at);
  const country = countryName(entry.country);
  const deviceLabel = [entry.device, entry.os, [entry.browser, entry.browserVersion].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(" · ");
  const sourceLabel = [summary.first.source || entry.source || "Direct", summary.first.medium || entry.medium]
    .filter(Boolean)
    .join(" / ");
  const details = [
    ["Visitor ID", visitor],
    ["Interest score", summary.score + "/100 (" + summary.tier + ")"],
    ["Country (IP)", country],
    ["Region / State", location?.region || entry.region || ""],
    ["Approx. city", location?.city || entry.city || ""],
    ["Public IP", location?.ip || ""],
    ["Device location", coordinates],
    ["Accuracy", position ? "± " + Math.ceil(position.accuracy) + " m" : ""],
    ["Device", deviceLabel],
    ["Max scroll", depth + "%"],
    ["Pages visited", paths.join(" → ")],
    ["Projects viewed", summary.projectSlugs.join(", ")],
    ["Source", sourceLabel],
    ["Campaign", summary.first.campaign || entry.campaign],
  ].filter(([, value]) => value);
  const metrics = [
    ["Visits", String(visits)],
    ["Active time", time(active)],
    ["Interest", summary.score + "/100"],
  ];
  const preview = [
    country,
    summary.score + "/100",
    entry.device,
    paths.length > 1 ? paths.length + " pages" : paths[0],
    active ? time(active) + " active" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const text = [
    title,
    stamp,
    ...metrics.concat(details).map(([label, value]) => label + " — " + value),
    map,
    ...sections.map(([name, seconds]) => sectionName(name) + " — " + time(seconds)),
    clicks.slice(-20).join(" → "),
  ].join("\n");

  const html = `<!doctype html><html lang="en"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta charset="utf-8"></head>
    <body style="margin:0;background:#eff3f8;font-family:Arial,Helvetica,sans-serif;color:#213853">
    <div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preview)}</div>
    <table ${table}><tr><td align="center" style="padding:14px 8px">
    <table ${table} style="max-width:540px;background:#ffffff;border-radius:18px;text-align:left;table-layout:fixed">
    <tr><td style="background:#112640;color:white;border-radius:18px 18px 0 0;padding:20px">
      <div style="font-size:11px;letter-spacing:1.6px;font-weight:bold;color:#77e1ce">NG &nbsp; / &nbsp; PORTFOLIO INSIGHTS</div>
      <h1 style="font-size:25px;line-height:31px;margin:13px 0 4px">${escapeHtml(title)}</h1>
      <div style="font-size:13px;color:#d5e3f3">${escapeHtml(stamp)}</div>
    </td></tr>
    <tr><td style="background:#e7f6f4;padding:16px 0">
      <table ${table}><tr>${metrics
        .map(
          (
            [label, value],
            i,
          ) => `<td align="center" width="33%" style="${i ? "border-left:1px solid #b8dedb" : ""}">
        <strong style="font-size:19px;color:#085e60">${value}</strong>
        <div style="margin-top:4px;font-size:12px;color:#345c60">${label}</div>
      </td>`,
        )
        .join("")}</tr></table>
    </td></tr>
    ${
      sections.length
        ? `<tr><td style="${divider}">
      <h2 style="${heading}">Time by section</h2>
      <table ${table}>${sections.map(([key, seconds]) => sectionRow(key, seconds, sections[0][1])).join("")}</table>
    </td></tr>`
        : ""
    }
    ${
      clicks.length
        ? `<tr><td style="${divider}">
      <h2 style="${heading}">Actions taken</h2>
      <div style="font-size:14px;line-height:22px;color:#09696c">${escapeHtml(clicks.slice(-20).join(" → "))}</div>
    </td></tr>`
        : ""
    }
    <tr><td style="${divider}">
      <h2 style="${heading}">Visit details</h2>
      <table ${table} style="table-layout:fixed">${details
        .map(
          ([label, value]) => `<tr>
        <td width="34%" valign="top" style="font-size:13px;padding:5px 0;color:#566980">${label}</td>
        <td align="right" style="font-size:13px;padding:5px 0;font-weight:600;word-break:break-word;overflow-wrap:anywhere">${escapeHtml(value)}</td>
      </tr>`,
        )
        .join("")}</table>
    ${map ? `<div style="margin-top:16px;text-align:center"><a href="${escapeHtml(map)}" style="display:inline-block;padding:12px 18px;background:#085e60;color:#ffffff;border-radius:9px;font-size:14px;text-decoration:none;font-weight:bold">View device location on Google Maps</a></div>` : ""}
    </td></tr></table></td></tr></table></body></html>`;
  return { subject: "Portfolio · " + title + " · " + visitor, text, html };
}
