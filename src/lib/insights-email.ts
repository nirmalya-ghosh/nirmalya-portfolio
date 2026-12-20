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

const tbl = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
const fontSans = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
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
  if (score >= 81) return { color: "#34D399", bg: "#064E3B", border: "#059669", bar: "#10B981" };
  if (score >= 61) return { color: "#38BDF8", bg: "#0C4A6E", border: "#0284C7", bar: "#0EA5E9" };
  if (score >= 41) return { color: "#FBBF24", bg: "#451A03", border: "#D97706", bar: "#F59E0B" };
  if (score >= 21) return { color: "#A5B4FC", bg: "#1E1B4B", border: "#6366F1", bar: "#818CF8" };
  return { color: "#94A3B8", bg: "#1E293B", border: "#334155", bar: "#64748B" };
}

function sectionLabel(text: string) {
  return `<div style="font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#64748B;margin:0 0 10px">${escapeHtml(text)}</div>`;
}

function renderSectionRow(name: string, seconds: number, longest: number) {
  const pct = Math.max(4, Math.round((100 * seconds) / Math.max(1, longest)));
  return `<tr>
    <td style="padding:5px 10px 5px 0;font-size:13px;color:#E2E8F0;white-space:nowrap">${escapeHtml(sectionName(name))}</td>
    <td width="100%" style="padding:5px 0">
      <table ${tbl} style="background:#1E293B;border-radius:999px"><tr>
        <td width="${pct}%" height="7" style="background:#14B8A6;border-radius:999px;font-size:1px;line-height:7px">&nbsp;</td>
        ${pct < 100 ? `<td height="7" style="font-size:1px;line-height:7px">&nbsp;</td>` : ""}
      </tr></table>
    </td>
    <td align="right" style="padding:5px 0 5px 12px;font-size:12px;font-weight:700;color:#5EEAD4;white-space:nowrap;font-family:${fontMono}">${fmtTime(seconds)}</td>
  </tr>`;
}

function renderDetailRow(label: string, value: string, mono = false, isLast = false) {
  return `<tr>
    <td valign="top" style="padding:8px 12px 8px 0;font-size:12px;color:#94A3B8;white-space:nowrap;${isLast ? "" : "border-bottom:1px solid #1E293B"}">${escapeHtml(label)}</td>
    <td align="right" valign="top" style="padding:8px 0;font-size:12px;font-weight:600;color:#F1F5F9;word-break:break-word;overflow-wrap:anywhere;${mono ? `font-family:${fontMono};` : ""}${isLast ? "" : "border-bottom:1px solid #1E293B"}">${escapeHtml(value)}</td>
  </tr>`;
}

export function insightsEmail(
  entry: Entry,
  history: Entry[],
  visits: number,
  location?: EmailLocation,
) {
  const position = location?.position;
  const coordinates = position
    ? `${position.latitude.toFixed(6)}, ${position.longitude.toFixed(6)}`
    : "";
  const mapUrl = coordinates
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`
    : "";

  const summary = buildSessionSummary(entry, history, visits, location);
  const sections = summary.sectionTotals;
  const active = summary.activeSeconds;
  const depth = summary.depth;
  const clicks = summary.clicks;
  const paths = summary.paths.length ? summary.paths : [entry.path];
  const visitor = entry.visitor.slice(0, 8);
  const isReturning = visits > 1;
  const stamp = ist(entry.at);
  const country = countryName(entry.country);
  const city = location?.city || entry.city || "";
  const region = location?.region || entry.region || "";

  const headline = [city, country].filter(Boolean).join(", ") || "Portfolio Visitor";
  const locationFull = [city, region, country].filter(Boolean).join(", ") || "Unknown";
  const deviceLabel = [
    entry.device,
    entry.os,
    [entry.browser, entry.browserVersion].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(" · ");
  const sourceBase = summary.first.source || entry.source || "Direct";
  const medium = summary.first.medium || entry.medium || "";
  const sourceLabel =
    medium && medium.toLowerCase() !== sourceBase.toLowerCase()
      ? `${sourceBase} · ${medium}`
      : sourceBase;

  const badgeText = isReturning ? `RETURNING · #${visits}` : "NEW VISIT";
  const badgeColor = isReturning ? "#38BDF8" : "#34D399";
  const badgeBg = isReturning ? "#0C4A6E" : "#064E3B";
  const badgeBorder = isReturning ? "#0284C7" : "#059669";
  const scorePct = Math.max(4, Math.min(100, summary.score));
  const tierColors = tierStyle(summary.score);

  const detailRows: { label: string; value: string; mono?: boolean }[] = [
    { label: "Location", value: locationFull },
    ...(location?.ip && location.ip !== "Unavailable"
      ? [{ label: "Network IP", value: location.ip, mono: true }]
      : []),
    { label: "Device", value: deviceLabel },
    { label: "Source", value: sourceLabel },
    ...(summary.first.campaign || entry.campaign
      ? [{ label: "Campaign", value: summary.first.campaign || entry.campaign }]
      : []),
    ...(summary.projectSlugs.length
      ? [{ label: "Projects", value: summary.projectSlugs.map(sectionName).join(", ") }]
      : []),
    ...(coordinates
      ? [
          {
            label: "GPS (Consented)",
            value: `${coordinates}${position ? ` (±${Math.ceil(position.accuracy)}m)` : ""}`,
            mono: true,
          },
        ]
      : []),
    { label: "Visitor ID", value: visitor, mono: true },
  ];

  const subject = `Portfolio · ${headline} · ${summary.score}/100 · ${isReturning ? `#${visits}` : "New"}`;
  const preview = [
    badgeText,
    `${summary.score}/100 ${summary.tier}`,
    `${fmtTime(active)} active`,
    `${depth}% scroll`,
    paths.length > 1 ? `${paths.length} pages` : sectionName(paths[0]),
  ].join(" · ");

  const text = [
    `${badgeText} — ${headline}`,
    stamp,
    `Interest: ${summary.score}/100 (${summary.tier})`,
    `Active time: ${fmtTime(active)} | Max scroll: ${depth}% | Visits: ${visits}`,
    `Journey: ${paths.map(sectionName).join(" → ")}`,
    ...sections.map(([k, s]) => `${sectionName(k)}: ${fmtTime(s)}`),
    ...(clicks.length ? [`Actions: ${clicks.slice(-15).join(" → ")}`] : []),
    ...detailRows.map((d) => `${d.label}: ${d.value}`),
    ...(mapUrl ? [`Maps: ${mapUrl}`] : []),
    `Dashboard: ${SHEET_URL}`,
  ].join("\n");

  const journeyPills = paths
    .slice(-8)
    .map(
      (p, idx) =>
        `${idx > 0 ? `<span style="color:#475569;padding:0 4px;font-size:12px">&#8594;</span>` : ""}` +
        `<span style="display:inline-block;padding:4px 10px;margin:2px 0;background:#1E293B;border:1px solid #334155;border-radius:999px;font-size:12px;font-weight:600;color:#E2E8F0">${escapeHtml(sectionName(p))}</span>`,
    )
    .join("");

  const actionPills = clicks
    .slice(-12)
    .map(
      (c) =>
        `<span style="display:inline-block;padding:4px 10px;margin:0 5px 5px 0;background:#0F2A3A;border:1px solid #0E7490;border-radius:999px;font-size:11px;font-weight:600;color:#67E8F9">${escapeHtml(c)}</span>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <meta name="supported-color-schemes" content="dark light">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#0B1120;font-family:${fontSans};color:#F1F5F9;-webkit-font-smoothing:antialiased">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preview)}</div>
  <table ${tbl} style="background:#0B1120">
    <tr>
      <td align="center" style="padding:20px 10px 28px">
        <table ${tbl} style="max-width:520px;background:#0F172A;border:1px solid #1E293B;border-radius:20px;overflow:hidden">

          <!-- Header -->
          <tr>
            <td style="padding:22px 22px 18px;background:#0F172A;border-bottom:1px solid #1E293B">
              <table ${tbl}>
                <tr>
                  <td valign="middle">
                    <span style="display:inline-block;padding:4px 8px;background:#1D4ED8;border-radius:7px;font-size:11px;font-weight:800;letter-spacing:0.8px;color:#FFFFFF">NG</span>
                    <span style="font-size:10px;font-weight:700;letter-spacing:1.4px;color:#64748B;padding-left:8px;vertical-align:middle">TELEMETRY</span>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:4px 10px;background:${badgeBg};border:1px solid ${badgeBorder};border-radius:999px;font-size:10px;font-weight:700;letter-spacing:0.7px;color:${badgeColor};white-space:nowrap">&#9679; ${escapeHtml(badgeText)}</span>
                  </td>
                </tr>
              </table>
              <h1 style="margin:16px 0 4px;font-size:24px;line-height:30px;font-weight:800;letter-spacing:-0.4px;color:#F8FAFC">${escapeHtml(headline)}</h1>
              <div style="font-size:12px;color:#94A3B8">${escapeHtml(stamp)} &nbsp;&#183;&nbsp; <span style="font-family:${fontMono};color:#CBD5E1">${escapeHtml(visitor)}</span></div>
            </td>
          </tr>

          <!-- Interest Score Card -->
          <tr>
            <td style="padding:18px 22px 0">
              <table ${tbl} style="background:#131C31;border:1px solid #1E293B;border-radius:14px">
                <tr>
                  <td style="padding:14px 16px">
                    <table ${tbl}>
                      <tr>
                        <td valign="middle">
                          <div style="font-size:10px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#64748B">Interest Score</div>
                          <div style="margin-top:4px">
                            <span style="font-size:26px;font-weight:800;color:#F8FAFC;font-family:${fontMono}">${summary.score}</span>
                            <span style="font-size:13px;font-weight:600;color:#64748B">/100</span>
                          </div>
                        </td>
                        <td align="right" valign="middle">
                          <span style="display:inline-block;padding:5px 11px;background:${tierColors.bg};border:1px solid ${tierColors.border};border-radius:999px;font-size:11px;font-weight:700;color:${tierColors.color};white-space:nowrap">${escapeHtml(summary.tier)}</span>
                        </td>
                      </tr>
                    </table>
                    <table ${tbl} style="margin-top:10px;background:#1E293B;border-radius:999px">
                      <tr>
                        <td width="${scorePct}%" height="6" style="background:${tierColors.bar};border-radius:999px;font-size:1px;line-height:6px">&nbsp;</td>
                        ${scorePct < 100 ? `<td height="6" style="font-size:1px;line-height:6px">&nbsp;</td>` : ""}
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 3-Card KPI Grid -->
          <tr>
            <td style="padding:12px 22px 0">
              <table ${tbl} style="border-collapse:separate;border-spacing:0">
                <tr>
                  <td width="32%" style="background:#131C31;border:1px solid #1E293B;border-radius:12px;padding:12px 8px;text-align:center">
                    <div style="font-size:18px;font-weight:800;color:#F8FAFC;font-family:${fontMono}">${fmtTime(active)}</div>
                    <div style="font-size:10px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:#64748B;margin-top:3px">Active</div>
                  </td>
                  <td width="2%"></td>
                  <td width="32%" style="background:#131C31;border:1px solid #1E293B;border-radius:12px;padding:12px 8px;text-align:center">
                    <div style="font-size:18px;font-weight:800;color:#F8FAFC;font-family:${fontMono}">${depth}%</div>
                    <div style="font-size:10px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:#64748B;margin-top:3px">Scroll</div>
                  </td>
                  <td width="2%"></td>
                  <td width="32%" style="background:#131C31;border:1px solid #1E293B;border-radius:12px;padding:12px 8px;text-align:center">
                    <div style="font-size:18px;font-weight:800;color:#F8FAFC;font-family:${fontMono}">${visits}</div>
                    <div style="font-size:10px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:#64748B;margin-top:3px">Visit #</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Journey Trail -->
          <tr>
            <td style="padding:18px 22px 0">
              ${sectionLabel("Journey")}
              <div style="line-height:28px">${journeyPills}</div>
            </td>
          </tr>

          <!-- Time by Section -->
          ${
            sections.length
              ? `<tr>
            <td style="padding:18px 22px 0">
              ${sectionLabel("Time by section")}
              <table ${tbl}>
                ${sections.map(([k, s]) => renderSectionRow(k, s, sections[0][1])).join("")}
              </table>
            </td>
          </tr>`
              : ""
          }

          <!-- Actions Taken -->
          ${
            clicks.length
              ? `<tr>
            <td style="padding:18px 22px 0">
              ${sectionLabel("Actions taken")}
              <div>${actionPills}</div>
            </td>
          </tr>`
              : ""
          }

          <!-- Session Profile Card -->
          <tr>
            <td style="padding:18px 22px 0">
              ${sectionLabel("Session profile")}
              <table ${tbl} style="background:#131C31;border:1px solid #1E293B;border-radius:14px">
                <tr>
                  <td style="padding:6px 16px">
                    <table ${tbl}>
                      ${detailRows
                        .map((row, i) =>
                          renderDetailRow(row.label, row.value, row.mono, i === detailRows.length - 1),
                        )
                        .join("")}
                    </table>
                  </td>
                </tr>
              </table>
              ${
                mapUrl
                  ? `<div style="margin-top:12px;text-align:center">
                <a href="${escapeHtml(mapUrl)}" style="display:inline-block;padding:10px 18px;background:#059669;color:#FFFFFF;border-radius:10px;font-size:13px;font-weight:700;text-decoration:none">Open Location on Google Maps &#8599;</a>
              </div>`
                  : ""
              }
            </td>
          </tr>

          <!-- Footer Actions -->
          <tr>
            <td style="padding:20px 22px 22px">
              <table ${tbl} style="border-top:1px solid #1E293B;padding-top:16px">
                <tr>
                  <td width="49%" style="padding-top:16px">
                    <a href="${SHEET_URL}" style="display:block;text-align:center;padding:10px 12px;background:#1D4ED8;color:#FFFFFF;border-radius:10px;font-size:12px;font-weight:700;text-decoration:none">Live Analytics Sheet &#8599;</a>
                  </td>
                  <td width="2%"></td>
                  <td width="49%" style="padding-top:16px">
                    <a href="${CLARITY_URL}" style="display:block;text-align:center;padding:10px 12px;background:#1E293B;border:1px solid #334155;color:#E2E8F0;border-radius:10px;font-size:12px;font-weight:700;text-decoration:none">Clarity Heatmaps &#8599;</a>
                  </td>
                </tr>
              </table>
              <div style="margin-top:14px;text-align:center;font-size:11px;color:#475569">
                nirmalya-portfolio.vercel.app &nbsp;&#183;&nbsp; 1 summary per session
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}
