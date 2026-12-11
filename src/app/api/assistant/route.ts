import { NextRequest, NextResponse } from "next/server";
import { getAllMergedProjects } from "@/lib/github";
import { getLeetCodeStats } from "@/lib/leetcode";
import { readStore } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const { question } = (await req.json()) as { question?: string };
    const q = (question || "").toLowerCase();

    const [store, projects, lc] = await Promise.all([
      readStore(),
      getAllMergedProjects(false),
      getLeetCodeStats("nirmalya2127"),
    ]);

    const { content, certifications } = store;

    if (q.includes("hiring") || q.includes("fit") || q.includes("why") || q.includes("intern")) {
      return NextResponse.json({
        answer: `${content.fullName} (${content.eyebrow}) brings verified algorithmic rigor (${lc.badgeName} on LeetCode with a ${lc.contestRating} rating, Top ${lc.topPercentage}%, ${lc.totalSolved} problems solved across Python, C++, and C) combined with hands-on AI/ML & full-stack builds like Structure-X and ${projects.length} total showcased repositories. He is ${content.availabilityText.toLowerCase()}.`,
      });
    }

    if (q.includes("leetcode") || q.includes("dsa") || q.includes("algo") || q.includes("contest")) {
      return NextResponse.json({
        answer: `On LeetCode (${lc.username}), Nirmalya holds the ${lc.badgeName} badge with a ${lc.contestRating} rating (peak ${lc.peakRating}, Top ${lc.topPercentage}%). He has solved ${lc.totalSolved} problems (${lc.easySolved} Easy, ${lc.mediumSolved} Medium, ${lc.hardSolved} Hard), led by ${lc.languages.map((l) => `${l.name} (${l.solved})`).join(", ")}.`,
      });
    }

    if (q.includes("project") || q.includes("github") || q.includes("structure")) {
      const top = projects
        .slice(0, 4)
        .map((p) => `• ${p.title} (${p.category}): ${p.tagline}`)
        .join("\n");
      return NextResponse.json({
        answer: `Nirmalya currently showcases ${projects.length} projects synced from GitHub and custom case studies:\n${top}\n\nVisit /projects to inspect every repository and interactive architecture details.`,
      });
    }

    if (q.includes("cert") || q.includes("achieve") || q.includes("linkedin")) {
      return NextResponse.json({
        answer: `There are ${certifications.length} verified certifications & achievements on /achievements, including "${certifications[0]?.title || "LeetCode Knight Badge"}".`,
      });
    }

    if (q.includes("skill") || q.includes("stack") || q.includes("tech")) {
      return NextResponse.json({
        answer: `Core stack: ${content.skills.slice(0, 12).map((s) => s.name).join(", ")}. He pairs AI/ML & Python pipelines with TypeScript/Next.js UI and Ethical Hacking fundamentals.`,
      });
    }

    if (q.includes("contact") || q.includes("email") || q.includes("reach") || q.includes("phone")) {
      return NextResponse.json({
        answer: `You can reach Nirmalya at ${content.contact.email} or ${content.contact.phone}, or connect on LinkedIn (${content.contact.linkedinUrl}) and GitHub (${content.contact.githubUrl}).`,
      });
    }

    return NextResponse.json({
      answer: `${content.fullName} is a B.Tech CSE ('29) student at KIIT focused on AI/ML, DSA (${lc.badgeName} · ${lc.totalSolved} solved), and security-aware full-stack engineering. Ask me about his Hiring Fit, LeetCode stats, GitHub Projects, Certifications, or Contact info!`,
    });
  } catch {
    return NextResponse.json({ error: "Assistant request failed." }, { status: 400 });
  }
}
