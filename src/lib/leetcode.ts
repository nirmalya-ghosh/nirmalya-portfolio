import { LeetCodeStats } from "@/types/portfolio";
import { FALLBACK_LEETCODE_STATS } from "./default-data";

const LEETCODE_GRAPHQL = "https://leetcode.com/graphql";

const USER_QUERY = `
query userProfile($username: String!) {
  allQuestionsCount {
    difficulty
    count
  }
  matchedUser(username: $username) {
    username
    profile {
      ranking
    }
    submitStatsGlobal {
      acSubmissionNum {
        difficulty
        count
      }
    }
    languageProblemCount {
      languageName
      problemsSolved
    }
    tagProblemCounts {
      advanced { tagName problemsSolved }
      intermediate { tagName problemsSolved }
      fundamental { tagName problemsSolved }
    }
    badges {
      displayName
    }
    userCalendar {
      streak
      totalActiveDays
      submissionCalendar
    }
  }
  userContestRanking(username: $username) {
    attendedContestsCount
    rating
    globalRanking
    topPercentage
    badge {
      name
    }
  }
}
`;

export async function getLeetCodeStats(
  username = "nirmalya2127",
  fresh = false
): Promise<LeetCodeStats> {
  try {
    const res = await fetch(LEETCODE_GRAPHQL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com",
      },
      body: JSON.stringify({
        query: USER_QUERY,
        variables: { username },
      }),
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 3600 } }),
    });

    if (!res.ok) return FALLBACK_LEETCODE_STATS;
    const json = await res.json();
    const user = json?.data?.matchedUser;
    if (!user) return FALLBACK_LEETCODE_STATS;

    const totals = (json?.data?.allQuestionsCount || []) as { difficulty: string; count: number }[];
    const ac = (user?.submitStatsGlobal?.acSubmissionNum || []) as { difficulty: string; count: number }[];

    const findCount = (arr: { difficulty: string; count: number }[], diff: string) =>
      arr.find((item) => item.difficulty === diff)?.count;

    const totalSolved = findCount(ac, "All") || FALLBACK_LEETCODE_STATS.totalSolved;
    const easySolved = findCount(ac, "Easy") ?? FALLBACK_LEETCODE_STATS.easySolved;
    const mediumSolved = findCount(ac, "Medium") ?? FALLBACK_LEETCODE_STATS.mediumSolved;
    const hardSolved = findCount(ac, "Hard") ?? FALLBACK_LEETCODE_STATS.hardSolved;

    const totalQuestions = findCount(totals, "All") || FALLBACK_LEETCODE_STATS.totalQuestions;
    const easyTotal = findCount(totals, "Easy") || FALLBACK_LEETCODE_STATS.easyTotal;
    const mediumTotal = findCount(totals, "Medium") || FALLBACK_LEETCODE_STATS.mediumTotal;
    const hardTotal = findCount(totals, "Hard") || FALLBACK_LEETCODE_STATS.hardTotal;

    const contest = json?.data?.userContestRanking;
    const calendarRaw = user?.userCalendar?.submissionCalendar;
    let submissionCalendar: Record<string, number> = {};
    if (typeof calendarRaw === "string") {
      try {
        submissionCalendar = JSON.parse(calendarRaw);
      } catch {
        submissionCalendar = {};
      }
    }

    const yearlySubmissions = Object.values(submissionCalendar).reduce((a, b) => a + b, 0);

    const languages = ((user?.languageProblemCount || []) as { languageName: string; problemsSolved: number }[])
      .sort((a, b) => b.problemsSolved - a.problemsSolved)
      .slice(0, 5)
      .map((l) => ({ name: l.languageName, solved: l.problemsSolved }));

    const tagData = user?.tagProblemCounts;
    const topics: LeetCodeStats["topics"] = [
      ...((tagData?.fundamental || []).slice(0, 3).map((t: { tagName: string; problemsSolved: number }) => ({
        name: t.tagName,
        solved: t.problemsSolved,
        tier: "Fundamental" as const,
      }))),
      ...((tagData?.intermediate || []).slice(0, 3).map((t: { tagName: string; problemsSolved: number }) => ({
        name: t.tagName,
        solved: t.problemsSolved,
        tier: "Intermediate" as const,
      }))),
      ...((tagData?.advanced || []).slice(0, 3).map((t: { tagName: string; problemsSolved: number }) => ({
        name: t.tagName,
        solved: t.problemsSolved,
        tier: "Advanced" as const,
      }))),
    ];

    const badges = ((user?.badges || []) as { displayName: string }[]).map((b) => b.displayName);

    return {
      username,
      totalSolved,
      totalQuestions,
      easySolved,
      easyTotal,
      mediumSolved,
      mediumTotal,
      hardSolved,
      hardTotal,
      contestRating: contest?.rating ? Math.round(contest.rating) : FALLBACK_LEETCODE_STATS.contestRating,
      peakRating: Math.max(
        FALLBACK_LEETCODE_STATS.peakRating,
        contest?.rating ? Math.round(contest.rating) : 0
      ),
      badgeName: contest?.badge?.name || FALLBACK_LEETCODE_STATS.badgeName,
      topPercentage: contest?.topPercentage
        ? Number(contest.topPercentage.toFixed(2))
        : FALLBACK_LEETCODE_STATS.topPercentage,
      globalRanking: contest?.globalRanking || FALLBACK_LEETCODE_STATS.globalRanking,
      contestsAttended: contest?.attendedContestsCount ?? FALLBACK_LEETCODE_STATS.contestsAttended,
      activeDays: user?.userCalendar?.totalActiveDays || FALLBACK_LEETCODE_STATS.activeDays,
      maxStreak: user?.userCalendar?.streak || FALLBACK_LEETCODE_STATS.maxStreak,
      yearlySubmissions: yearlySubmissions || FALLBACK_LEETCODE_STATS.yearlySubmissions,
      languages: languages.length > 0 ? languages : FALLBACK_LEETCODE_STATS.languages,
      topics: topics.length > 0 ? topics : FALLBACK_LEETCODE_STATS.topics,
      badges: badges.length > 0 ? badges : FALLBACK_LEETCODE_STATS.badges,
      submissionCalendar,
      source: "live",
    };
  } catch {
    return FALLBACK_LEETCODE_STATS;
  }
}
