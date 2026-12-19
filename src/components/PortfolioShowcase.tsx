"use client";

import { ProjectCover } from "./ProjectCover";
import Link from "next/link";
import { useState } from "react";
import { Activity, ArrowUpRight, Award, Cpu, Radio, ChartNoAxesCombined } from "lucide-react";
import { caseHref, caseStudies } from "@/lib/showcase";
import { ProjectWalkthrough } from "./ProjectWalkthrough";

const roles = {
  "AI/ML": { slugs: ["structure-x", "vitalis", "aadhaarinsight-pro"], label: "See the FPGA research", href: "/research#fpga-review" },
  "Software Engineering": { slugs: ["pransetu", "structure-x", "vitalis"], label: "See a merged architecture PR", href: "/research#contributions" },
  "Cybersecurity": { slugs: ["pransetu", "structure-x", "vitalis"], label: "See NASA recognition", href: "/research#security-research" },
};
const visuals = [Activity, Cpu, Radio, ChartNoAxesCombined];

export function SelectedWork({ slugs }: { slugs: readonly string[] }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${slugs.length === 3 ? "lg:grid-cols-3" : ""}`}>
      {slugs.map((slug) => {
        const index = caseStudies.findIndex((study) => study.slug === slug);
        const study = caseStudies[index];
        const Icon = visuals[index];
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

export function PortfolioShowcase() {
  const [role, setRole] = useState<keyof typeof roles>("AI/ML");
  const active = roles[role];
  return (
    <div id="selected-work" className="scroll-mt-28 space-y-5">
      <section aria-labelledby="selected-work-title" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="selected-work-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Selected work</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            <a href="/resume/download" className="liquid-pill rounded-full px-4 py-2 font-semibold">Download résumé</a>
            <a href="#contact" className="liquid-pill rounded-full px-4 py-2 font-semibold">Contact</a>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Explore portfolio by role">
          {(Object.keys(roles) as (keyof typeof roles)[]).map((name) => (
            <button type="button" key={name} aria-pressed={role === name} onClick={() => setRole(name)}
              className={`min-h-11 rounded-full px-4 text-sm font-semibold ${role === name ? "bg-blue-700 text-white" : "liquid-pill"}`}>{name}</button>
          ))}
        </div>
        <div aria-live="polite">
          <Link className="mb-3 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4" href={active.href}>{active.label} <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
          <SelectedWork slugs={active.slugs} />
        </div>
      </section>
      <ProjectWalkthrough slug="structure-x" compact />
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-current/15 liquid-glass p-4">
        <Award aria-hidden="true" className="size-5 shrink-0 text-blue-600 dark:text-sky-400" />
        <Link className="font-semibold underline underline-offset-4" href="/achievements#recognition">NASA Letter of Recognition</Link>
        <Link className="text-sm font-semibold underline underline-offset-4" href="/research">Research and technical notes</Link>
      </div>
    </div>
  );
}
