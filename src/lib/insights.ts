export const sections = [
  "hero",
  "selected-work",
  "journey",
  "proof",
  "projects",
  "internships",
  "certifications",
  "awards",
  "process",
  "skills",
  "contact",
];

export const actions = [
  "Resume",
  "Assistant",
  "GitHub",
  "LinkedIn",
  "LeetCode",
  "Instagram",
  "Email",
  "Copy email",
  "Phone",
  "External link",
  "Live demo",
  "Download",
  "Case study",
  "Contact opened",
  "Contact sent",
  "Share",
];

export type TechMeta = {
  screen?: string;
  viewport?: string;
  orientation?: string;
  dpr?: number;
  colorScheme?: string;
  reducedMotion?: string;
  touch?: string;
  connection?: string;
  cookiesEnabled?: string;
  pwa?: string;
  language?: string;
  timezone?: string;
};

export type VisitEvent = {
  visitor: string;
  session: string;
  event: string;
  kind: "start" | "page" | "activity" | "summary";
  path: string;
  source: string;
  medium?: string;
  campaign: string;
  depth: number;
  times: Record<string, number>;
  clicks: string[];
  tech?: TechMeta;
};

export type Entry = VisitEvent & {
  at: string;
  country: string;
  region?: string;
  city?: string;
  timezone?: string;
  device: string;
  os?: string;
  browser: string;
  browserVersion?: string;
  trafficClass?: "Visitor" | "Likely Owner";
};

export type EmailLocation = {
  ip: string;
  city: string;
  region?: string;
  timezone?: string;
  position?: { latitude: number; longitude: number; accuracy: number };
};

export function ist(at: string) {
  return (
    new Date(at).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "medium",
    }) + " IST"
  );
}

export function istDate(at: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(at));
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function countryName(code: string) {
  return /^[A-Z]{2}$/.test(code)
    ? new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code
    : code || "Unknown";
}

export function ranked(values: Record<string, number>) {
  return Object.entries(values).sort((a, b) => b[1] - a[1]);
}

export function duration(seconds: number) {
  return Math.floor(seconds / 60) + "m " + (seconds % 60) + "s";
}

export function isProjectPage(path: string) {
  return /^\/projects\/[\w-]+$/.test(path) && path !== "/projects/stories";
}

export function countPageViews(events: Pick<Entry, "kind">[]) {
  return events.filter(e => e.kind === "start" || e.kind === "page").length;
}

export function scoreSession(
  history: Entry[],
  visits: number,
): { score: number; tier: string } {
  const totals: Record<string, number> = {};
  const projectSlugs = new Set<string>();
  const allClicks = new Set<string>();
  let depth = 0;

  for (const event of history) {
    depth = Math.max(depth, event.depth || 0);
    if (isProjectPage(event.path)) projectSlugs.add(event.path);
    for (const click of event.clicks || []) allClicks.add(click);
    for (const [key, seconds] of Object.entries(event.times || {})) {
      totals[key] = (totals[key] || 0) + seconds;
    }
  }

  const activeSeconds = Object.values(totals).reduce((sum, s) => sum + s, 0);

  let score = 0;
  if (activeSeconds > 60) score += 10;
  if (depth >= 75) score += 5;
  if ((totals.journey || 0) > 0 || (totals.hero || 0) > 0) score += 5;
  if ((totals.skills || 0) > 0) score += 5;
  if (projectSlugs.size >= 2) score += 15;
  else if (projectSlugs.size === 1 || allClicks.has("Case study")) score += 8;
  if (allClicks.has("GitHub")) score += 10;
  if (allClicks.has("Live demo")) score += 10;
  if (allClicks.has("Resume")) score += 10;
  if (allClicks.has("Download")) score += 15;
  if (allClicks.has("Email") || allClicks.has("Copy email") || allClicks.has("Contact sent")) {
    score += 10;
  }
  if (visits > 1) score += 5;

  score = Math.min(100, score);
  const tier =
    score >= 81
      ? "High-intent visitor"
      : score >= 61
        ? "Highly interested visitor"
        : score >= 41
          ? "Engaged visitor"
          : score >= 21
            ? "Exploring visitor"
            : "Casual visitor";

  return { score, tier };
}

export function buildSessionSummary(
  entry: Entry,
  history: Entry[],
  visits: number,
  location?: EmailLocation,
) {
  const ordered = history.length ? history : [entry];
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  const totals: Record<string, number> = {};
  const paths: string[] = [];
  const projectSlugs: string[] = [];
  const clicks: string[] = [];
  const timelineParts: string[] = [];
  let tech: TechMeta | undefined;
  let depth = 0;

  for (const event of ordered) {
    depth = Math.max(depth, event.depth || 0);
    if (event.tech && !tech) tech = event.tech;
    if (event.path && (event.kind === "start" || event.kind === "page" || !paths.length)) {
      paths.push(event.path);
      const t = new Date(event.at).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour12: false,
      });
      timelineParts.push(`${t} ${event.path}`);
    }
    if (isProjectPage(event.path) && !projectSlugs.includes(event.path)) {
      projectSlugs.push(event.path);
    }
    for (const click of event.clicks || []) {
      clicks.push(click);
      const t = new Date(event.at).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour12: false,
      });
      timelineParts.push(`${t} ${click}`);
    }
    for (const [key, seconds] of Object.entries(event.times || {})) {
      totals[key] = (totals[key] || 0) + seconds;
    }
  }

  const sectionTotals = ranked(totals).filter(([, seconds]) => seconds > 0);
  const activeSeconds = sectionTotals.reduce((sum, [, seconds]) => sum + seconds, 0);
  const sessionDuration = Math.max(
    activeSeconds,
    Math.round((new Date(last.at).getTime() - new Date(first.at).getTime()) / 1000),
  );
  const clickSet = new Set(clicks);
  const { score, tier } = scoreSession(ordered, visits);
  const tz = tech?.timezone || location?.timezone || entry.timezone || "Asia/Kolkata";
  let localTime = "";
  try {
    localTime = new Date(entry.at).toLocaleString("en-IN", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    localTime = "";
  }
  const gpsUrl = location?.position
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${location.position.latitude.toFixed(6)},${location.position.longitude.toFixed(6)}`,
      )}`
    : "";

  const cookiesPwa = [
    tech?.cookiesEnabled ? `Cookies: ${tech.cookiesEnabled}` : "",
    tech?.pwa ? `Mode: ${tech.pwa}` : "",
  ]
    .filter(Boolean)
    .join(" / ");

  const browserLabel = [entry.browser, entry.browserVersion].filter(Boolean).join(" ");
  const yesNo = (flag: boolean) => (flag ? "Yes" : "No");

  // Matches Sessions!A:AW (49 columns) in Google Sheets exactly.
  const sheetRow: (string | number)[] = [
    entry.session,
    entry.visitor.slice(0, 8),
    istDate(first.at),
    ist(first.at),
    visits > 1 ? "Returning" : "New",
    visits,
    countryName(entry.country),
    location?.region || entry.region || "",
    location?.city || entry.city || "",
    tz,
    localTime,
    tech?.language || "",
    entry.device,
    entry.os || "",
    browserLabel,
    tech?.screen || "",
    tech?.viewport || "",
    tech?.orientation || "",
    tech?.dpr ?? "",
    tech?.colorScheme || "",
    tech?.reducedMotion || "",
    tech?.touch || "",
    tech?.connection || "",
    cookiesPwa,
    first.source || entry.source || "Direct",
    first.medium || entry.medium || "",
    first.campaign || entry.campaign || "",
    paths[0] || entry.path,
    paths[paths.length - 1] || entry.path,
    paths.join(" → "),
    countPageViews(ordered),
    activeSeconds,
    sessionDuration,
    depth,
    sectionTotals.map(([name]) => name).join(", "),
    projectSlugs.join(", "),
    yesNo(clickSet.has("Resume")),
    yesNo(clickSet.has("Download")),
    yesNo(clickSet.has("GitHub")),
    yesNo(clickSet.has("Live demo")),
    yesNo(clickSet.has("LinkedIn")),
    yesNo(clickSet.has("Copy email") || clickSet.has("Email")),
    yesNo(clickSet.has("Contact sent")),
    score,
    tier,
    clicks.slice(-25).join(" → "),
    gpsUrl,
    [
      ...timelineParts.slice(-25),
      ...sectionTotals.map(([section, seconds]) => section + " " + duration(seconds)),
    ].join(" | "),
    entry.trafficClass || (ordered.some((e) => e.trafficClass === "Likely Owner") ? "Likely Owner" : "Visitor"),
  ];

  return {
    first,
    last,
    paths,
    projectSlugs,
    clicks,
    sectionTotals,
    activeSeconds,
    sessionDuration,
    depth,
    score,
    tier,
    tz,
    localTime,
    gpsUrl,
    sheetRow,
  };
}
