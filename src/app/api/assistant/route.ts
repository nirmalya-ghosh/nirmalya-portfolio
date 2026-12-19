import { NextRequest, NextResponse } from "next/server";
import { getAllMergedProjects } from "@/lib/github";
import { getLeetCodeStats } from "@/lib/leetcode";
import { caseHref, caseStudies, getCaseStudy } from "@/lib/showcase";
import { readStore } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const { question } = (await req.json()) as { question?: string };
    const q = typeof question==="string" ? question.toLowerCase() : "";

    if (typeof question !== "string" || !question.trim() || question.length > 500) {
      return NextResponse.json({ error: "Enter a question up to 500 characters." }, { status: 400 });
    }

    if (/resume|résumé|\bcv\b/.test(q)) return NextResponse.json({
      answer:"Download the current PDF or review the short profile.",
      sources:[{label:"Download resume",href:"/resume/download"},{label:"Recruiter view",href:"/recruiter"}]
    });
    if (/profile|summari|about nirmalya/.test(q)) {
      const {content}=await readStore();
      return NextResponse.json({answer:content.fullName+" · "+content.headline+". "+content.subheadline,
        sources:[{label:"Recruiter view",href:"/recruiter"},{label:"Engineering journey",href:"/#journey"}]});
    }
    const study = /astra[- ]?x/.test(q) ? getCaseStudy("astra-x")
      : /sentinel/.test(q) ? getCaseStudy("sentinel-swarm")
      : /aws|treasury/.test(q) ? getCaseStudy("aws_glitch")
      : q.includes("structur") || q.includes("best ml") ? getCaseStudy("structure-x")
      : q.includes("vitalis") || q.includes("rppg") ? getCaseStudy("vitalis")
        : q.includes("pransetu") || q.includes("offline sos") ? getCaseStudy("pransetu")
          : q.includes("aadhaar") || q.includes("forecast") ? getCaseStudy("aadhaarinsight-pro") : undefined;
    if (study) {
      return NextResponse.json({
        answer: `${study.summary} ${study.role} ${study.limitation}`,
        sources: [{ label: `${study.title} case study`, href: caseHref(study.slug) }, ...study.evidence.slice(0, 2)],
      });
    }

    if (/nasa|disclos|cybersecurity|security research/.test(q)) {
      return NextResponse.json({
        answer: "NASA's Office of the Chief Information Officer recognized Nirmalya's responsible security reporting in June 2026.",
        sources: [{ label: "NASA Letter of Recognition", href: "/achievements#recognition" },
          { label: "Responsible security research", href: "/research#security-research" }],
      });
    }

    if (/research|publication|fpga|paper/.test(q)) {
      return NextResponse.json({
        answer: "Nirmalya is first author of a review of FPGA-based CNN acceleration for low-latency UAV object detection, accepted for oral presentation at AISIGH–SD 2026.",
        sources: [{ label: "Research and literature comparison", href: "/research#fpga-review" }],
      });
    }

    if (/contribut|personally|which parts|what did|recruiter|best project/.test(q)) {
      return NextResponse.json({
        answer: caseStudies.slice(0, 3).map((item) => item.title+" — "+item.role).join("\n"),
        sources: caseStudies.slice(0, 3).map((item) => ({ label: item.title, href: caseHref(item.slug) })),
      });
    }

    const [store, projects, lc] = await Promise.all([
      readStore(),
      getAllMergedProjects(false),
      getLeetCodeStats("nirmalya2127"),
    ]);

    const { content, certifications } = store;

    if (q.includes("hiring") || q.includes("fit") || q.includes("intern")) {
      return NextResponse.json({
        sources:[{label:"Recruiter view",href:"/recruiter"},{label:"LeetCode",href:content.contact.leetcodeUrl}],
        answer: `${content.fullName} (${content.eyebrow}) brings verified algorithmic rigor (${lc.badgeName} on LeetCode with a ${lc.contestRating} rating, Top ${lc.topPercentage}%, ${lc.totalSolved} problems solved across Python, C++, and C) combined with hands-on AI/ML & full-stack builds like Structure-X and ${projects.length} total showcased repositories. He is ${content.availabilityText.toLowerCase()}.`,
      });
    }

    if (q.includes("leetcode") || q.includes("dsa") || q.includes("algo") || q.includes("contest")) {
      return NextResponse.json({
        sources:[{label:"LeetCode",href:content.contact.leetcodeUrl}],
        answer: `On LeetCode (${lc.username}), Nirmalya holds the ${lc.badgeName} badge with a ${lc.contestRating} rating (peak ${lc.peakRating}, Top ${lc.topPercentage}%). He has solved ${lc.totalSolved} problems (${lc.easySolved} Easy, ${lc.mediumSolved} Medium, ${lc.hardSolved} Hard), led by ${lc.languages.map((l) => `${l.name} (${l.solved})`).join(", ")}.`,
      });
    }

    if (q.includes("project") || q.includes("github") || q.includes("structure")) {
      const top = projects
        .slice(0, 4)
        .map((p) => `• ${p.title} (${p.category}): ${p.tagline}`)
        .join("\n");
      return NextResponse.json({
        answer: `Nirmalya currently showcases ${projects.length} projects synced from GitHub and custom case studies:\n${top}`,
        sources: [{ label: "Project catalog and flagship case studies", href: "/projects" }],
      });
    }

    if (q.includes("cert") || q.includes("achieve") || q.includes("linkedin")) {
      return NextResponse.json({
        answer: "Highlights include the Echelon 2026 team win, NASA recognition for responsible disclosure and LeetCode Knight. The gallery lists "+certifications.length+" entries.",
        sources:[{label:"Awards",href:"/#awards"},{label:"Credentials",href:"/achievements"}],
      });
    }

    if (q.includes("skill") || q.includes("stack") || q.includes("tech")) {
      return NextResponse.json({
        sources:[{label:"Technical skills",href:"/#skills"}],
        answer: `Core stack: ${content.skills.slice(0, 12).map((s) => s.name).join(", ")}. He pairs AI/ML & Python pipelines with TypeScript/Next.js UI and Ethical Hacking fundamentals.`,
      });
    }

    if (q.includes("contact") || q.includes("email") || q.includes("reach") || q.includes("phone")) {
      return NextResponse.json({
        sources:[{label:"Contact form",href:"/#contact"},{label:"LinkedIn",href:content.contact.linkedinUrl}],
        answer: `You can reach Nirmalya at ${content.contact.email} or ${content.contact.phone}, or connect on LinkedIn (${content.contact.linkedinUrl}) and GitHub (${content.contact.githubUrl}).`,
      });
    }

    return NextResponse.json({
      answer:"I don’t have verified information for that question. I can help with projects, skills, research or credentials.",
      sources:[{label:"Ask Nirmalya directly",href:"/#contact"}],
    });
  } catch {
    return NextResponse.json({ error: "Assistant request failed." }, { status: 400 });
  }
}
