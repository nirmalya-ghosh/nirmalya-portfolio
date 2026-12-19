import {checks} from "@/lib/validation";
import { EngineeringFlow } from "@/components/EngineeringFlow";
import { StructureArchitecture } from "@/components/StructureArchitecture";
import { ProjectCover } from "@/components/ProjectCover";
import { ArrowLeft, ArrowRight, ArrowUpRight, Code2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectWalkthrough } from "@/components/ProjectWalkthrough";
import { caseStudies, getCaseStudy } from "@/lib/showcase";

type RouteProps = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return caseStudies.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: RouteProps) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();
  const title=study.title+" · Nirmalya Ghosh";
  const images=["/share/"+study.slug];
  return {title,description:study.summary,alternates:{canonical:"/projects/"+study.slug},
    openGraph:{title,description:study.summary,images},twitter:{card:"summary_large_image",title,images}};
}
export default async function CaseStudyPage({ params }: RouteProps) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();
  const index = caseStudies.indexOf(study);
  const next = caseStudies[(index + 1) % caseStudies.length];
  const [result,check,nextTest]=checks[study.slug];
  const flowOnly=["aws_glitch","astra-x","sentinel-swarm"].includes(study.slug);
  const headlines: Record<string, string> = {
    "astra-x":"Can we separate motion from background clutter?",
    "sentinel-swarm":"What should an analyst verify before acting?",
    "structure-x": "Which signals drive a bridge’s risk score?",
    vitalis: "A contactless check-in for teams on shift",
    aws_glitch: "How do two reviewers share one budget safely?",
    pransetu: "What happens to an SOS when the network drops?",
    "aadhaarinsight-pro": "How well can enrollment trends predict demand?",
  };
  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <nav className="flex items-center justify-between text-sm font-semibold">
        <Link href="/projects" className="inline-flex items-center gap-2"><ArrowLeft size={16} /> All projects</Link>
        <span className="text-xs uppercase tracking-widest">Case study 0{index+1} / 0{caseStudies.length}</span>
      </nav>
      <header className="liquid-glass rounded-3xl p-2 sm:p-3">
        <ProjectCover slug={study.slug} eager />
        <div className="space-y-4 p-3 pt-5 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-widest">{study.field}</p>
          <h1 className="max-w-3xl text-balance text-2xl font-bold tracking-tight sm:text-4xl">
            <span className="sr-only">{study.title} · </span>{headlines[study.slug]}
          </h1>
          <p className="max-w-2xl leading-relaxed">{study.summary}</p>
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <a className="rounded-full bg-blue-700 px-5 py-3 text-white" href={flowOnly?"#request-flow":"#walkthrough"}>{study.slug === "aadhaarinsight-pro" ? "Explore results" : "Try the walkthrough"}</a>
            {study.demo && <a className="liquid-pill inline-flex items-center gap-2 rounded-full px-4 py-3" href={study.demo}>{study.slug === "pransetu" ? "Operator sign-in" : "Live project"} <ArrowUpRight size={16} /></a>}
            <a className="inline-flex items-center gap-2 px-3 py-3" href={study.repo}><Code2 size={17} /> Source code</a>
          </div>
        </div>
      </header>
      <section className="liquid-glass grid gap-5 rounded-3xl p-5 sm:grid-cols-[1.4fr_1fr] sm:p-6">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest">My contribution</h2>
          <p className="mt-2 leading-relaxed">{study.role}</p>
          <p className="mt-3 text-sm font-semibold">{study.team}</p>
        </div>
        <div className="border-t border-current/15 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <h2 className="text-xs font-bold uppercase tracking-widest">Technology</h2>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs">{study.stack.map(item => <li key={item} className="liquid-pill rounded-full px-3 py-1.5">{item}</li>)}</ul>
        </div>
      </section>
      {study.slug === "vitalis" && (
        <section aria-labelledby="vitalis-overview" className="liquid-glass space-y-4 rounded-3xl p-5 sm:p-6">
          <h2 id="vitalis-overview" className="text-2xl font-bold tracking-tight">What happens during a check-in?</h2>
          <p className="leading-relaxed">A worker opens the camera preview. The dashboard displays simulated heart rate, heart rate variability (HRV), stress, fatigue and an overall wellness score. The timeline and alerts show how a supervisor could review changes across a session.</p>
          <dl className="grid grid-cols-3 gap-2">
            {[["2 s", "Update interval"], ["20", "Recent readings"], ["10 s", "Save interval"]].map(([value,label]) => (
              <div key={label} className="rounded-2xl border border-white/50 bg-white/15 p-2 sm:p-4">
                <dt className="text-xs font-semibold">{label}</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm leading-relaxed"><strong>Data flow.</strong> The camera preview is real. The simulator generates readings independently of the video. The scan request sends numerical values, a user identifier and session metadata without video frames.</p>
        </section>
      )}
      {!flowOnly && <ProjectWalkthrough slug={study.slug} />}
      <EngineeringFlow slug={study.slug} />
      <section className="grid gap-3 md:grid-cols-3">
        {[["The problem",study.problem],["Design decision",study.decision],["Limitations",study.limitation]].map(([title,body]) =>
          <div key={title} className="liquid-glass rounded-3xl p-5">
            <h2 className="font-bold">{title}</h2><p className="mt-2 text-sm leading-relaxed">{body}</p>
          </div>)}
      </section>
      {study.slug === "structure-x" ? (
        <StructureArchitecture repo={study.repo} evidence={study.evidence} />
      ) : (
        <section id="architecture" className="liquid-glass scroll-mt-28 space-y-5 rounded-3xl p-5 sm:p-6">
          <h2 className="text-2xl font-bold tracking-tight">{study.slug === "vitalis" ? "How Vitalis processes a check-in" : study.slug === "pransetu" ? "The journey of one SOS" : study.slug === "aws_glitch" ? "Inside a reimbursement request" : flowOnly ? "How the workflow fits together" : "From raw records to a forecast"}</h2>
          <ol className="grid gap-3 md:grid-cols-3">
            {study.stages.map((stage,i) => (
              <li key={stage.title}>
                <a className="block h-full rounded-2xl border border-white/50 bg-white/15 p-4 hover:border-current" href={study.repo+(stage.path.endsWith("/api")?"/tree/main/":"/blob/main/")+stage.path}>
                  <span className="flex items-center justify-between text-xs font-semibold">0{i+1}<ArrowUpRight size={16} /></span>
                  <h3 className="mt-4 font-bold">{stage.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed">{stage.output}</p>
                </a>
              </li>
            ))}
          </ol>
          <h2 className="border-t border-current/15 pt-4 text-lg font-bold">Project evidence</h2>
          <div className="flex flex-wrap gap-3">
            {study.evidence.map(({href,label}) => <a key={href} href={href} className="liquid-pill inline-flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold">{label}<ArrowUpRight className="shrink-0" size={16} /></a>)}
          </div>
        </section>
      )}
      <section className="liquid-glass rounded-3xl p-6 space-y-3">
        <h2 className="text-xs uppercase font-semibold tracking-widest">Validation and next steps</h2>
        <h3 className="font-bold text-2xl">{result}</h3><p>{check}</p>
        <p><strong>Next test. </strong>{nextTest}</p>
        <a className="inline-block font-semibold underline underline-offset-4" href={study.evidence[0].href}>{study.evidence[0].label} ↗</a>
      </section>
      <Link href={"/projects/"+next.slug} className="liquid-glass flex items-center justify-between rounded-3xl p-5">
        <div><p className="text-xs font-bold uppercase tracking-widest">Next case study</p><p className="mt-1 text-xl font-bold">{next.title}</p></div><ArrowRight />
      </Link>
    </article>
  );
}
