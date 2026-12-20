"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const EMPTY_SUBSCRIBE = () => () => {};
const getClientTodayIso = () => new Date().toISOString().slice(0, 10);
const getServerTodayIso = () => "2026-12-10";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  GitFork,
  RefreshCw,
  Star,
} from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";
import { LiquidCard } from "./LiquidCard";
import { GithubIcon, LeetCodeIcon } from "./BrandIcons";
import { activitySummary, type HeatmapDay } from "@/lib/heatmap";

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

function buildLeetCodeHeatmap(calendar: Record<string, number>, endDateIso: string): HeatmapDay[] {
  const map = new Map<string, number>();
  for (const [tsStr, count] of Object.entries(calendar || {})) {
    const ts = Number(tsStr);
    if (!Number.isFinite(ts)) continue;
    const d = new Date(ts * 1000).toISOString().slice(0, 10);
    map.set(d, (map.get(d) || 0) + count);
  }

  const days: HeatmapDay[] = [];
  const parsedEnd = Date.parse(`${endDateIso}T00:00:00Z`);
  const endUtc = Number.isFinite(parsedEnd) ? parsedEnd : Date.UTC(2026, 11, 9);
  const startRaw = endUtc - 363 * 86400000;
  const startDay = new Date(startRaw).getUTCDay();
  const startUtc = startRaw - startDay * 86400000;
  const totalDays = Math.floor((endUtc - startUtc) / 86400000) + 1;
  if (!map.size) return [];

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(startUtc + i * 86400000).toISOString().slice(0, 10);
    const count = map.get(d) || 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count <= 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
    days.push({ date: d, count, level });
  }
  return days;
}

function getCellClass(level: 0 | 1 | 2 | 3 | 4, theme: "dark" | "light") {
  if (level === 0) {
    return theme === "dark"
      ? "bg-white/[0.11] border border-white/[0.07]"
      : "bg-slate-900/[0.09] border border-slate-900/[0.08]";
  }
  if (theme === "light") {
    if (level === 1) return "bg-emerald-500/40";
    if (level === 2) return "bg-emerald-500/65";
    if (level === 3) return "bg-emerald-600/85";
    return "bg-emerald-600";
  }
  if (level === 1) return "bg-emerald-500/40";
  if (level === 2) return "bg-emerald-500/65";
  if (level === 3) return "bg-emerald-400/85";
  return "bg-emerald-400";
}

function formatReadableDate(iso: string) {
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${SHORT_MONTHS[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

const HeatmapGrid = React.memo(function HeatmapGrid({
  days,
  unitLabel,
  theme,
}: {
  days: HeatmapDay[];
  unitLabel: string;
  theme: "dark" | "light";
}) {
  const [hovered, setHovered] = useState<HeatmapDay | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const { weeks, monthLabels } = useMemo(() => {
    const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
    if (sorted.length === 0) {
      return {
        weeks: [] as (HeatmapDay | null)[][],
        monthLabels: [] as (string | null)[],
      };
    }

    const firstWeekday = new Date(`${sorted[0].date}T00:00:00Z`).getUTCDay();
    const padded: (HeatmapDay | null)[] = [
      ...Array.from({ length: firstWeekday }, () => null),
      ...sorted,
    ];
    while (padded.length % 7 !== 0) {
      padded.push(null);
    }

    const cols: (HeatmapDay | null)[][] = [];
    for (let i = 0; i < padded.length; i += 7) {
      cols.push(padded.slice(i, i + 7));
    }

    const labels: (string | null)[] = cols.map(() => null);
    let lastMonth = -1;
    let lastLabelIdx = -4;

    cols.forEach((col, wIdx) => {
      const sample = col.find((d): d is HeatmapDay => d !== null);
      if (!sample) return;
      const month = new Date(`${sample.date}T00:00:00Z`).getUTCMonth();
      if (month !== lastMonth) {
        if (wIdx - lastLabelIdx >= 3) {
          labels[wIdx] = SHORT_MONTHS[month];
          lastLabelIdx = wIdx;
        }
        lastMonth = month;
      }
    });

    return { weeks: cols, monthLabels: labels };
  }, [days]);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
    updateScrollButtons();

    const onResize = () => updateScrollButtons();
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [weeks.length, updateScrollButtons]);

  const [visible, reveal] = useState(false);
  useEffect(()=>{
    const grid=scrollRef.current;
    if(!grid)return;
    const observer=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){reveal(true);observer.disconnect();}
    });
    observer.observe(grid);
    return ()=>observer.disconnect();
  },[days.length]);
  const summary = useMemo(() => activitySummary(days), [days]);
  if(!days.length) return <p className="text-xs">Daily {unitLabel} activity is unavailable. Try refreshing the source.</p>;
  const {current,longest,months}=summary;
  const peak=Math.max(1,...months.map(([,total])=>total));
  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <div className={visible?"activity-visible space-y-2.5 min-w-0":"space-y-2.5 min-w-0"}>
      <p className="text-xs font-semibold">Current streak · {current}d &nbsp; Longest in view · {longest}d</p>
      <div className="grid grid-cols-6 gap-1 text-center text-[11px] tabular-nums" aria-label={"Monthly "+unitLabel+" totals"}>
        {months.map(([month,total])=><div key={month} title={month+" · "+total+" "+unitLabel+"s"}>
          <strong>{total}</strong>
          <div className="mx-auto flex h-8 w-2/3 items-end"><div className="w-full rounded-t bg-emerald-600/70" style={{height:total/peak*100+"%"}} /></div>
          {SHORT_MONTHS[Number(month.slice(5))-1]}
        </div>)}
      </div>
      <p className="text-[11px] opacity-75">Monthly {unitLabel}s through {formatReadableDate(days[days.length-1].date)}</p>
      {/* Top Info + Scroll Controls + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
        <span className="opacity-75 truncate">
          {hovered
            ? `${hovered.count} ${unitLabel}${hovered.count === 1 ? "" : "s"} on ${formatReadableDate(
                hovered.date
              )}`
            : "Hover or tap any square · Scroll timeline"}
        </span>

        <div className="flex items-center gap-2.5 ml-auto">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              disabled={!canScrollLeft}
              aria-label={`Scroll ${unitLabel} heatmap earlier`}
              className="liquid-pill w-6 h-6 rounded-full flex items-center justify-center disabled:opacity-30 hover:bg-white/15 transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              disabled={!canScrollRight}
              aria-label={`Scroll ${unitLabel} heatmap latest`}
              className="liquid-pill w-6 h-6 rounded-full flex items-center justify-center disabled:opacity-30 hover:bg-white/15 transition"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 opacity-80">
            <span className="text-[10px]">Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`w-[10px] h-[10px] rounded-[2px] ${getCellClass(lvl, theme)}`}
              />
            ))}
            <span className="text-[10px]">More</span>
          </div>
        </div>
      </div>

      {/* Scrollable 52-Week Calendar Viewport (Unified across Mobile & Desktop) */}
      <div className="liquid-glass-droplet rounded-2xl p-3 sm:p-3.5 min-w-0">
        <div className="flex items-start gap-2 min-w-0">
          {/* Pinned Weekday Labels */}
          <div className="w-7 shrink-0 pt-5 select-none" aria-hidden="true">
            <div className="grid grid-rows-7 gap-[3px]">
              {WEEKDAY_LABELS.map((label, idx) => (
                <span
                  key={idx}
                  className="h-[12px] md:h-[14px] text-[9px] leading-none flex items-center opacity-55"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Horizontal Scroll Track */}
          <div
            ref={scrollRef}
            onScroll={updateScrollButtons}
            className="flex-1 min-w-0 heatmap-scroll pb-2"
            tabIndex={0}
            aria-label={`${unitLabel} activity calendar across 52 weeks`}
          >
            <div className="w-max">
              {/* Dynamic Aligned Month Headers */}
              <div className="flex gap-[3px] h-4 mb-1 select-none">
                {monthLabels.map((month, wIdx) => (
                  <div
                    key={wIdx}
                    className="w-[12px] md:w-[14px] shrink-0 overflow-visible relative"
                  >
                    {month && (
                      <span className="text-[10px] leading-4 opacity-60 whitespace-nowrap">
                        {month}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Week Columns */}
              <div className="flex gap-[3px]">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} style={{animationDelay:wIdx*12+"ms"}} className="activity-week grid grid-rows-7 gap-[3px] shrink-0">
                    {week.map((day, dIdx) =>
                      day ? (
                        <button
                          key={day.date}
                          type="button"
                          onMouseEnter={() => setHovered(day)}
                          onFocus={() => setHovered(day)}
                          onClick={() => setHovered(day)}
                          title={`${day.count} ${unitLabel}${day.count === 1 ? "" : "s"} on ${formatReadableDate(day.date)}`}
                          aria-label={`${day.count} ${unitLabel}${day.count === 1 ? "" : "s"} on ${formatReadableDate(day.date)}`}
                          className={`w-[12px] h-[12px] md:w-[14px] md:h-[14px] rounded-[2.5px] transition-transform hover:scale-125 focus:scale-125 focus:outline-none focus:ring-1 focus:ring-sky-400 ${getCellClass(
                            day.level,
                            theme
                          )}`}
                        />
                      ) : (
                        <span
                          key={`pad-${wIdx}-${dIdx}`}
                          className="w-[12px] h-[12px] md:w-[14px] md:h-[14px]"
                          aria-hidden="true"
                        />
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export function CodingStatsBoxes() {
  const {
    content,
    leetcode,
    setLeetcode,
    githubStats,
    setGithubStats,
    theme,
    notify,
    refreshAll,
  } = usePortfolio();

  const [syncingLC, setSyncingLC] = useState(false);
  const [syncingGH, setSyncingGH] = useState(false);
  const todayIso = useSyncExternalStore(
    EMPTY_SUBSCRIBE,
    getClientTodayIso,
    getServerTodayIso
  );

  const handleSyncLeetCode = async () => {
    setSyncingLC(true);
    try {
      const res = await fetch("/api/leetcode?sync=1", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.source !== "live") throw new Error("LeetCode unavailable");
        setLeetcode(data);
        notify(
          `LeetCode synced (${data.totalSolved} solved · ${data.badgeName} ${data.contestRating})`,
          "success"
        );
      } else {
        notify("Could not refresh LeetCode right now", "error");
      }
    } catch {
      notify("Network error syncing LeetCode", "error");
    } finally {
      setSyncingLC(false);
    }
  };

  const handleSyncGitHub = async () => {
    setSyncingGH(true);
    try {
      const res = await fetch("/api/github/stats?sync=1", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.source !== "live") throw new Error("GitHub unavailable");
        setGithubStats(data);
        await refreshAll();
        notify(
          `GitHub synced (${data.totalContributions} contributions · ${data.repoCount} repos)`,
          "success"
        );
      } else {
        notify("Could not refresh GitHub right now", "error");
      }
    } catch {
      notify("Network error syncing GitHub", "error");
    } finally {
      setSyncingGH(false);
    }
  };

  const lcHeatmap = useMemo(
    () => buildLeetCodeHeatmap(leetcode.submissionCalendar, todayIso),
    [leetcode.submissionCalendar, todayIso]
  );

  const ghHeatmap = useMemo(
    () => githubStats?.source === "live" ? githubStats.heatmap.filter(day => day.date <= todayIso) : [],
    [githubStats, todayIso]
  );
  // Multi-segment donut stroke math
  const circumference = 2 * Math.PI * 48; // ~301.59
  const totalSolvedSafe = Math.max(1, leetcode.totalSolved);
  const easyArc = (leetcode.easySolved / totalSolvedSafe) * circumference;
  const medArc = (leetcode.mediumSolved / totalSolvedSafe) * circumference;
  const hardArc = (leetcode.hardSolved / totalSolvedSafe) * circumference;

  const maxTopic = Math.max(1, ...leetcode.topics.map((t) => t.solved));

  return (
    <div className="grid lg:grid-cols-2 gap-6 items-stretch">
      {/* BOX 1: LEETCODE LIVE PROGRESS */}
      <LiquidCard className="p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0 h-full" tilt={false}>
        <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span
              className={`p-2.5 rounded-2xl border ${
                theme === "light"
                  ? "bg-slate-900/[0.06] text-slate-950 border-slate-900/15"
                  : "bg-amber-500/15 text-amber-400 border-amber-400/25"
              }`}
            >
              <LeetCodeIcon className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-400">
                01 · Problem Solving
              </p>
              <h3 className="font-bold text-lg sm:text-xl leading-tight">
                LeetCode · {leetcode.badgeName} ({leetcode.contestRating})
              </h3>
              <p className="text-xs opacity-70 mt-0.5">
                Peak {leetcode.peakRating} · Top {leetcode.topPercentage}% · Rank #
                {leetcode.globalRanking.toLocaleString("en-US")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncLeetCode}
              disabled={syncingLC}
              className="liquid-pill px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-500/20 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-400 ${syncingLC ? "animate-spin" : ""}`} />
              <span>{syncingLC ? "Syncing..." : "Sync Live"}</span>
            </button>
            <a
              href={content.contact.leetcodeUrl}
              target="_blank"
              rel="noreferrer"
              className="liquid-pill p-2 rounded-full hover:bg-white/10"
              title="Open LeetCode Profile"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Donut + Difficulty Split */}
        <div className="liquid-glass-droplet rounded-2xl p-4 grid sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5 flex flex-col items-center">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.1"
                    strokeWidth="10"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="10"
                    strokeDasharray={`${easyArc} ${circumference}`}
                    strokeDashoffset={0}
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="10"
                    strokeDasharray={`${medArc} ${circumference}`}
                    strokeDashoffset={-easyArc}
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth="10"
                    strokeDasharray={`${hardArc} ${circumference}`}
                    strokeDashoffset={-(easyArc + medArc)}
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-2xl font-extrabold tabular-nums">{leetcode.totalSolved}</p>
                  <p className="text-[10px] tabular-nums opacity-65">/ {leetcode.totalQuestions}</p>
                </div>
              </div>
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              {[
                {
                  label: "Easy",
                  solved: leetcode.easySolved,
                  total: leetcode.easyTotal,
                  color: "bg-emerald-400",
                },
                {
                  label: "Medium",
                  solved: leetcode.mediumSolved,
                  total: leetcode.mediumTotal,
                  color: "bg-amber-400",
                },
                {
                  label: "Hard",
                  solved: leetcode.hardSolved,
                  total: leetcode.hardTotal,
                  color: "bg-rose-400",
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span>{row.label}</span>
                    <span>
                      {row.solved} / {row.total}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-current/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${Math.min(100, (row.solved / row.total) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Topic Mastery + Languages & Badges */}
          <div className="space-y-3.5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span>Topic Mastery</span>
                <span className="tabular-nums text-[11px] opacity-70">
                  {lcHeatmap.length ? leetcode.yearlySubmissions+" submissions · "+leetcode.activeDays+" active days" : "Activity unavailable"}
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-x-5 gap-y-2">
                {leetcode.topics.slice(0, 6).map((t) => (
                  <div key={t.name} className="space-y-1">
                    <div className="flex justify-between text-[11px] tabular-nums">
                      <span className="truncate font-medium">{t.name}</span>
                      <span>{t.solved}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-current/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${Math.round((t.solved / maxTopic) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {leetcode.languages.map((lang) => (
                <span
                  key={lang.name}
                  className="liquid-pill px-2.5 py-1 rounded-full text-[11px] tabular-nums"
                >
                  {lang.name}: {lang.solved}
                </span>
              ))}
              {leetcode.badges.map((b) => (
                <span
                  key={b}
                  className={`px-2.5 py-1 rounded-full text-[11px] border ${
                    theme === "light"
                      ? "bg-slate-900/[0.06] text-slate-950 border-slate-900/15 font-medium"
                      : "bg-blue-500/15 text-blue-400 border-blue-400/25"
                  }`}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>

        {leetcode.source!=="live" && <p className="text-xs">Saved profile snapshot · LeetCode is unavailable</p>}
        {/* Scrollable LeetCode Submission Heatmap */}
        <div className="mt-auto pt-4 border-t border-current/10">
          <HeatmapGrid days={lcHeatmap} unitLabel="submission" theme={theme} />
        </div>
      </LiquidCard>

      {/* BOX 2: GITHUB LIVE PROGRESS */}
      <LiquidCard className="p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0 h-full" tilt={false}>
        <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span
              className={`p-2.5 rounded-2xl border ${
                theme === "light"
                  ? "bg-slate-900/[0.06] text-slate-950 border-slate-900/15"
                  : "bg-emerald-500/15 text-emerald-400 border-emerald-400/25"
              }`}
            >
              <GithubIcon className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-400">
                02 · Open Source &amp; Commits
              </p>
              <h3 className="font-bold text-lg sm:text-xl leading-tight">
                GitHub · {ghHeatmap.length ? githubStats?.totalContributions.toLocaleString("en-US") : "—"}{" "}
                Contributions
              </h3>
              <p className="text-xs opacity-70 mt-0.5">
                @{githubStats?.username || content.contact.githubUsername} ·{" "}
                {githubStats?.repoCount ?? "—"} Public Repos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncGitHub}
              disabled={syncingGH}
              className="liquid-pill px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-500/20 transition"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-emerald-400 ${syncingGH ? "animate-spin" : ""}`}
              />
              <span>{syncingGH ? "Syncing..." : "Sync Live"}</span>
            </button>
            <a
              href={content.contact.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="liquid-pill p-2 rounded-full hover:bg-white/10"
              title="Open GitHub Profile"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* 4 Key GitHub Stat Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="liquid-glass-droplet rounded-2xl p-3.5">
            <p className="text-[10px] tabular-nums opacity-65 flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-400" />
              Active Days
            </p>
            <p className="text-xl font-extrabold tabular-nums mt-0.5">
              {ghHeatmap.length ? githubStats?.activeDays : "—"}
            </p>
          </div>
          <div className="liquid-glass-droplet rounded-2xl p-3.5">
            <p className="text-[10px] tabular-nums opacity-65 flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-400" />
              Max Streak
            </p>
            <p className="text-xl font-extrabold tabular-nums mt-0.5">
              {ghHeatmap.length ? githubStats?.maxStreak : "—"}d
            </p>
          </div>
          <div className="liquid-glass-droplet rounded-2xl p-3.5">
            <p className="text-[10px] tabular-nums opacity-65 flex items-center gap-1">
              <Star className="w-3 h-3 text-yellow-400" />
              Total Stars
            </p>
            <p className="text-xl font-extrabold tabular-nums mt-0.5">
              {githubStats?.totalStars ?? 0}
            </p>
          </div>
          <div className="liquid-glass-droplet rounded-2xl p-3.5">
            <p className="text-[10px] tabular-nums opacity-65 flex items-center gap-1">
              <GitFork className="w-3 h-3 text-blue-400" />
              Total Forks
            </p>
            <p className="text-xl font-extrabold tabular-nums mt-0.5">
              {githubStats?.totalForks ?? 0}
            </p>
          </div>
        </div>

        {/* Language Breakdown + Active Engineering Focus */}
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Repository Language Breakdown</span>
              <span className="tabular-nums text-[11px] opacity-70">
                Across {githubStats?.repoCount ?? "—"} Repos
              </span>
            </div>

            <div className="h-3 w-full rounded-full overflow-hidden flex bg-current/10">
              {(githubStats?.languages || []).map((lang) => (
                <div
                  key={lang.name}
                  style={{ width: `${Math.max(4, lang.pct)}%`, backgroundColor: lang.color }}
                  title={`${lang.name}: ${lang.pct}%`}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-0.5">
              {(githubStats?.languages || []).map((lang) => (
                <div key={lang.name} className="flex items-center gap-2 text-xs tabular-nums">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: lang.color }}
                  />
                  <span className="truncate">{lang.name}</span>
                  <span className="opacity-65 ml-auto">{lang.pct}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="liquid-glass-droplet rounded-2xl p-3.5 space-y-2">
            <p className="text-[11px] tabular-nums uppercase tracking-widest text-emerald-400 font-semibold">
              Active Engineering Focus
            </p>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {content.nowBuilding.map((item) => (
                <div key={item.title} className="text-[11px] space-y-0.5">
                  <p className="font-semibold">{item.title}</p>
                  <p className="opacity-70 line-clamp-2 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        </div>

        {/* Scrollable GitHub Contribution Heatmap */}
        <div className="mt-auto pt-4 border-t border-current/10">
          <HeatmapGrid days={ghHeatmap} unitLabel="contribution" theme={theme} />
        </div>
      </LiquidCard>
    </div>
  );
}
