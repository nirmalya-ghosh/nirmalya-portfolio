import { fetchGitHubRepos } from "./github";
import { buildRollingHeatmap, type HeatmapDay } from "./heatmap";

export type { HeatmapDay };

export interface GitHubStats {
  username: string;
  totalContributions: number;
  repoCount: number;
  totalStars: number;
  totalForks: number;
  activeDays: number;
  maxStreak: number;
  languages: { name: string; count: number; pct: number; color: string }[];
  heatmap: HeatmapDay[];
  source: "live" | "fallback";
}

const LANG_COLORS: Record<string, string> = {
  Python: "#3572A5",
  TypeScript: "#3178C6",
  JavaScript: "#F1E05A",
  HTML: "#E34C26",
  CSS: "#563D7C",
  "C++": "#F34B7D",
  C: "#555555",
  Java: "#B07219",
  "Jupyter Notebook": "#DA5B0B",
};

async function fetchGitHubContributionsHtml(
  username: string,
  fresh = false
): Promise<{ total: number; days: HeatmapDay[] } | null> {
  try {
    const res = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions`,
      {
        headers: { "User-Agent": "nirmalya-portfolio-app" },
        ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 900 } }),
      }
    );
    if (!res.ok) return null;
    const html = await res.text();

    const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
    const total = totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : 0;

    // Parse each <td ... data-date="YYYY-MM-DD" ... data-level="0..4"> plus tooltip counts
    const tooltipCounts = new Map<string, number>();
    const tooltipRegex = /for="(contribution-day-component-[^"]+)"[^>]*>([^<]+)</g;
    let tm: RegExpExecArray | null;
    while ((tm = tooltipRegex.exec(html)) !== null) {
      const id = tm[1];
      const text = tm[2];
      const numMatch = text.match(/^(\d+)\s+contribution/i);
      tooltipCounts.set(id, numMatch ? Number(numMatch[1]) : 0);
    }

    const days: HeatmapDay[] = [];
    const tdRegex = /<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g;
    let cm: RegExpExecArray | null;
    while ((cm = tdRegex.exec(html)) !== null) {
      const tdTag = cm[0];
      const date = cm[1];
      const levelMatch = tdTag.match(/\bdata-level="([0-4])"/);
      if (!levelMatch) continue;
      const idMatch = tdTag.match(/\bid="(contribution-day-component-[^"]+)"/);
      const level = Number(levelMatch[1]) as 0 | 1 | 2 | 3 | 4;
      const count = idMatch
        ? (tooltipCounts.get(idMatch[1]) ?? (level === 0 ? 0 : level * 2))
        : (level === 0 ? 0 : level * 2);
      days.push({ date, count, level });
    }

    days.sort((a, b) => a.date.localeCompare(b.date));
    return {
      total: total || days.reduce((s, d) => s + d.count, 0),
      days,
    };
  } catch {
    return null;
  }
}

export async function getGitHubStats(
  username = "nirmalya-ghosh",
  fresh = false
): Promise<GitHubStats> {
  const [repos, contrib] = await Promise.all([
    fetchGitHubRepos(username).catch(() => []),
    fetchGitHubContributionsHtml(username, fresh),
  ]);

  const langCounts = new Map<string, number>();
  let totalStars = 0;
  let totalForks = 0;

  for (const r of repos) {
    totalStars += r.stargazers_count || 0;
    totalForks += r.forks_count || 0;
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
    }
  }

  const totalLangRepos = Array.from(langCounts.values()).reduce((a, b) => a + b, 0) || 1;
  const languages = Array.from(langCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / totalLangRepos) * 100),
      color: LANG_COLORS[name] || "#60a5fa",
    }));

  const heatmap =
    contrib && contrib.days.length > 0
      ? contrib.days
      : buildRollingHeatmap(new Date().toISOString().slice(0, 10));
  let activeDays = 0;
  let maxStreak = 0;
  let curStreak = 0;
  for (const d of heatmap) {
    if (d.count > 0 || d.level > 0) {
      activeDays += 1;
      curStreak += 1;
      if (curStreak > maxStreak) maxStreak = curStreak;
    } else {
      curStreak = 0;
    }
  }

  return {
    username,
    totalContributions: contrib?.total || 635,
    repoCount: repos.length || 48,
    totalStars,
    totalForks,
    activeDays: activeDays || 51,
    maxStreak: maxStreak || 10,
    languages:
      languages.length > 0
        ? languages
        : [
            { name: "Python", count: 18, pct: 42, color: "#3572A5" },
            { name: "TypeScript", count: 12, pct: 28, color: "#3178C6" },
            { name: "JavaScript", count: 8, pct: 19, color: "#F1E05A" },
            { name: "HTML", count: 5, pct: 11, color: "#E34C26" },
          ],
    heatmap,
    source: contrib ? "live" : "fallback",
  };
}
