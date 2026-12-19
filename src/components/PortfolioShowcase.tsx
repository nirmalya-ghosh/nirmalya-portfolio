"use client";

import { ProjectCover } from "./ProjectCover";
import Link from "next/link";
import {useRouter} from "next/navigation";
import { useState } from "react";
import { Activity, ArrowUpRight, Award, Cpu, Radio, ChartNoAxesCombined } from "lucide-react";
import { caseHref, caseStudies } from "@/lib/showcase";

import { EditorialHeading } from "./EditorialHeading";
import { LiquidCard } from "./LiquidCard";
import { usePortfolio } from "./PortfolioProvider";
import { GithubIcon } from "./BrandIcons";

const categories = ["Flagships", "All Projects", "AI & ML", "Software Engineering", "Cloud & DevOps", "Cybersecurity", "Data Science"] as const;
type Category = typeof categories[number];
type Work = {
  slug: string;
  name: string;
  focus: string;
  field: string;
  categories: Category[];
  repo?: string;
  badge?: string;
};

const work: Work[] = [
  { slug: "pransetu", name: "PRANSETU", focus: "Emergency Response Intelligence", field: "Offline-first systems", categories: ["Flagships", "Software Engineering", "Cloud & DevOps"], badge: "Featured" },
  { slug: "structure-x", name: "StructureX", focus: "Infrastructure Risk Intelligence", field: "Explainable machine learning", categories: ["Flagships", "AI & ML", "Data Science"], badge: "Echelon 2026 Winner" },
  { slug: "vitalis", name: "Vitalis", focus: "Contactless Workforce Wellness", field: "Computer vision & full-stack", categories: ["Flagships", "AI & ML", "Software Engineering"], badge: "Featured" },
  { slug: "astra-x", name: "ASTRA-X", focus: "Astronomical Object Detection", field: "Scientific computing", categories: ["AI & ML", "Data Science"], repo: "ASTRA-X" },
  { slug: "sentinel-swarm", name: "Sentinel Swarm", focus: "Autonomous Security Operations", field: "Agentic AI", categories: ["AI & ML", "Cybersecurity"], repo: "sentinel-swarm" },
  { slug: "aws_glitch", name: "AWS GLITCH", focus: "Serverless Financial Infrastructure", field: "Cloud engineering", categories: ["Cloud & DevOps", "Software Engineering"], repo: "AWS_GLITCH" },
  { slug: "aadhaarinsight-pro", name: "AadhaarInsight Pro", focus: "Digital Identity Analytics & Forecasting", field: "UIDAI Data Hackathon 2026", categories: ["Data Science"] },
];

type FilterProps = {onInterest?: (tab:"All"|"Full-Stack"|"Security & DevOps"|"AI & Data")=>void};
function FeaturedWork({onInterest}:FilterProps) {
  const router=useRouter();
  const navigate=(slug:string)=>(event:{preventDefault:()=>void})=>{
    if(!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector(".reduced-motion"))return;
    const card=document.querySelector<HTMLElement>('#projects [data-project="'+slug+'"] img');
    if(!card)return;
    event.preventDefault();
    card.style.viewTransitionName="project-banner";
    const transition=document.startViewTransition(()=>new Promise<void>(resolve=>{
      const observer=new MutationObserver(()=>{
        const banner=document.querySelector<HTMLImageElement>("main article header img[data-banner]");
        if(!banner)return;
        observer.disconnect();
        banner.decode().catch(()=>{}).then(done);
      });
      function done(){
        observer.disconnect();
        clearTimeout(timeout);
        resolve();
      }
      const timeout=setTimeout(done,750);
      observer.observe(document.body,{childList:true,subtree:true});
      router.push(caseHref(slug));
    }));
    transition.finished.finally(()=>card.style.removeProperty("view-transition-name"));
  };
  const [category, setCategory] = useState<Category>("Flagships");
  const priority:Partial<Record<Category,string[]>>={
    "AI & ML":["structure-x","astra-x","vitalis","sentinel-swarm"],
    "Cloud & DevOps":["aws_glitch","pransetu"],
    "Data Science":["aadhaarinsight-pro","structure-x","astra-x"]
  };
  const order=priority[category];
  const visible=work.filter(item=>category==="All Projects"||item.categories.includes(category));
  if(order)visible.sort((a,b)=>order.indexOf(a.slug)-order.indexOf(b.slug));
  const { projects, auth, editMode } = usePortfolio();
  return (
    <section id="projects" aria-labelledby="selected-work-title" className="scroll-mt-28 space-y-5">
      <div>
        <h2 id="selected-work-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          <EditorialHeading text="Featured Work" />
        </h2>
        <p className="mt-2 text-sm leading-relaxed sm:text-base">Choose a discipline to filter my projects and technical skills.</p>
      </div>
      <div role="group" aria-label="Filter featured work" className="flex flex-wrap gap-2">
        {categories.map(label => (
          <button key={label} type="button" aria-pressed={category === label} onClick={() => {
              setCategory(label);
              onInterest?.(label==="AI & ML" || label==="Data Science" ? "AI & Data" :
                label==="Software Engineering" ? "Full-Stack" :
                label==="Cybersecurity" || label==="Cloud & DevOps" ? "Security & DevOps" : "All");
            }}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${category === label ? "bg-blue-700 text-white" : "liquid-pill"}`}>{label}</button>
        ))}
      </div>
      {category==="Cybersecurity" && <Link className="inline-block text-sm font-semibold underline" href="/research#security-research">Responsible disclosure and NASA recognition ↗</Link>}
      <div aria-live="polite" className={visible.length===2 || visible.length===4 || category==="Data Science" ? "grid gap-5 sm:grid-cols-2" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
        {visible.map(({slug, name, focus, field, repo, badge}, index) => {

          const study = caseStudies.find(item => item.slug === slug);
          const project = projects.find(item => item.slug === slug || item.githubUrl === study?.repo);
          const source = study?.repo ?? project?.githubUrl ?? `https://github.com/nirmalya-ghosh/${repo}`;
          const analytics = slug === "aadhaarinsight-pro";
          const wide = analytics || visible.length===1;
          return (
            <LiquidCard key={slug} data-project={slug} className={`grid min-w-0 gap-4 p-4 sm:p-5 ${wide ? "col-span-full items-center md:grid-cols-[2fr_3fr] md:gap-8" : "grid-rows-[auto_1fr]"}`}>
              <Link prefetch={false} onNavigate={study ? navigate(slug):undefined} href={study ? caseHref(slug) : source} aria-label={`Open ${name} ${study ? "case study" : "repository"}`} className="block rounded-2xl">
                <ProjectCover slug={slug} image={project?.bannerImage} />
              </Link>
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span className="tabular-nums opacity-75">0{index+1}</span>
                  {badge && <span className="liquid-pill inline-flex items-center gap-1 rounded-full px-3 py-1">{slug === "structure-x" && <Award size={14} />}{badge}</span>}
                </div>
                <h3 className="text-xl font-bold tracking-tight">{name}</h3>
                <p className="text-sm font-semibold">{focus}</p>
                <p className="text-sm opacity-80">{field}</p>
                {slug==="astra-x" && <Link href="/writing#sky" className="text-sm underline">60/62 injected detections recovered ↗</Link>}
                {wide && !analytics && <p className="mt-2 text-sm leading-relaxed">{slug === "aws_glitch"
                  ? "A serverless club ledger tracks reimbursement requests, checks receipts and records approval decisions."
                  : "A security operations dashboard brings incident investigation and multiple AI agents into one workspace."}</p>}
                {analytics && <dl className="my-2 grid grid-cols-3 gap-2 border-y border-current/15 py-3">
                  {[["5M+", "Aggregate records"], ["36", "Regions"], ["0.53", "Forecast R²"]].map(([value,label]) => (
                    <div key={label} className="flex flex-col-reverse justify-end gap-1">
                      <dt className="text-xs">{label}</dt><dd className="text-xl font-bold tabular-nums sm:text-2xl">{value}</dd>
                    </div>
                  ))}
                </dl>}
                <div className="mt-auto flex flex-wrap items-center gap-4 pt-3 text-sm font-semibold">
                  <a href={source} className="inline-flex items-center gap-1.5 hover:underline"><GithubIcon className="size-4" />Repo</a>
                  {study && <Link className="inline-flex items-center gap-1 hover:underline" onNavigate={navigate(slug)} href={caseHref(slug)}>Case Study <ArrowUpRight size={16} /></Link>}
                </div>
              </div>
            </LiquidCard>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/projects" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-blue-700 px-5 text-sm font-semibold text-white">View All GitHub Projects <ArrowUpRight size={16} /></Link>
        <Link href="/projects/stories" className="inline-flex items-center gap-1 text-sm font-semibold">Explore project stories <ArrowUpRight size={16}/></Link>
        {auth.authenticated && editMode && <Link href="/projects" className="text-sm font-semibold underline">Manage projects</Link>}
        <a href="#contact" className="text-sm font-semibold">Contact</a>
      </div>
    </section>
  );
}

const visuals = [Activity, Cpu, Radio, ChartNoAxesCombined];

export function SelectedWork({ slugs }: { slugs: readonly string[] }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${slugs.length === 3 ? "lg:grid-cols-3" : ""}`}>
      {slugs.map((slug) => {
        const index = caseStudies.findIndex((study) => study.slug === slug);
        const study = caseStudies[index];
        const Icon = visuals[index] ?? Cpu;
        return (
          <Link key={slug} href={caseHref(slug)}
            className="group min-w-0 rounded-2xl border border-current/15 liquid-glass p-4 transition-colors hover:border-blue-500 focus-visible:outline-2 focus-visible:outline-blue-600">
            <div className="mb-3 flex items-center justify-between gap-3">
              <Icon aria-hidden="true" className="size-5 text-blue-600 dark:text-sky-400" />
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </div>
            <ProjectCover slug={slug} />
            <p className="mt-4 text-xs font-medium opacity-75">{study.field}</p>
            <h3 className="mt-1 text-lg font-bold">{study.title}</h3>
            <p className="mt-1 text-sm leading-relaxed">{study.summary}</p>
          </Link>
        );
      })}
    </div>
  );
}

export function PortfolioShowcase(props:FilterProps) {
  return (
    <div id="selected-work" className="scroll-mt-28 space-y-5">
      <FeaturedWork {...props} />
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-current/15 liquid-glass p-4">
        <Award aria-hidden="true" className="size-5 shrink-0 text-blue-600 dark:text-sky-400" />
        <Link className="font-semibold underline underline-offset-4" href="/achievements#recognition">NASA Letter of Recognition</Link>
        <Link className="text-sm font-semibold underline underline-offset-4" href="/research">Research and technical notes</Link>
      </div>
    </div>
  );
}
