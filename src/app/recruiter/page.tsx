"use client";

import Link from "next/link";
import { usePortfolio } from "@/components/PortfolioProvider";
import { caseStudies } from "@/lib/showcase";

export default function Recruiter(){
  const {content,setResumeModalOpen}=usePortfolio();
  return <article className="liquid-glass mx-auto max-w-5xl rounded-3xl p-6 sm:p-10 space-y-7">
    <header className="space-y-3">
      <p className="text-xs font-bold uppercase tracking-widest">{content.availabilityText}</p>
      <h1 className="text-4xl sm:text-6xl font-bold tracking-tight">{content.fullName}</h1>
      <p className="font-semibold">B.Tech Computer Science ? KIIT University ? Year 2, Semester 4</p>
      <p>{content.headline}</p>
      <div className="flex flex-wrap gap-3 text-sm font-semibold">
        <button onClick={()=>setResumeModalOpen(true)} className="liquid-glass-blue rounded-full px-5 py-3">View resume</button>
        <a className="liquid-pill rounded-full px-5 py-3" href={content.contact.githubUrl}>GitHub ?</a>
        <a className="liquid-pill rounded-full px-5 py-3" href={"mailto:"+content.contact.email}>Email me ?</a>
      </div>
    </header>
    <div className="grid gap-3 sm:grid-cols-3">
      {["pransetu","structure-x","vitalis"].map(slug=>{
        const study=caseStudies.find(s=>s.slug===slug)!;
        return <Link key={slug} href={"/projects/"+slug} className="liquid-glass rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-xl">{study.title} ?</h2>
          <p className="text-sm leading-relaxed">{study.role}</p>
          <p className="text-xs font-semibold">{study.stack.slice(0,4).join(" ? ")}</p>
        </Link>
      })}
    </div>
    <div className="flex flex-wrap gap-5 text-sm font-semibold underline underline-offset-4">
      <Link href="/projects/structure-x">Echelon 2026 winner</Link>
      <Link href="/achievements#recognition">NASA recognition</Link>
      <a href={content.contact.leetcodeUrl}>LeetCode Knight ?</a>
      <Link href="/#internships">Internship & credentials</Link>
      <Link href="/research">Research</Link>
    </div>
  </article>
}
