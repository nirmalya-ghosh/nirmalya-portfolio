import { StructureArchitecture } from "@/components/StructureArchitecture";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchitectureExplorer, ProjectWalkthrough } from "@/components/ProjectWalkthrough";
import { caseStudies, getCaseStudy } from "@/lib/showcase";

type RouteProps = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return caseStudies.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: RouteProps) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();
  return { title: `${study.title} Case Study · Nirmalya Ghosh`, description: study.summary };
}
export default async function CaseStudyPage({ params }: RouteProps) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();
  return (
    <article className="mx-auto max-w-4xl space-y-8">
      <header className="space-y-4">
        <Link href="/projects" className="text-sm font-semibold underline underline-offset-4">All projects</Link>
        <p className="text-sm font-semibold">{study.field}</p>
        {study.slug === "structure-x" ? (
          <h1>
            <Image src="/structure-x-bridge.png" width={1672} height={941}
              alt="Structure-X ? AI for Infrastructure Risk" loading="eager"
              sizes="(min-width: 896px) 896px, 100vw" className="h-auto w-full rounded-3xl" />
          </h1>
        ) : (
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">{study.title}</h1>
        )}
        <p className="max-w-2xl text-lg">{study.summary}</p>
        <div className="flex flex-wrap gap-2">
          <a className="liquid-pill rounded-full px-4 py-2 text-sm font-semibold" href={study.repo}>View repository</a>
          {study.demo && <a className="rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white" href={study.demo}>Open live project</a>}
        </div>
        <ul className="flex flex-wrap gap-2 text-xs">{study.stack.map((item) => <li className="liquid-pill rounded-full px-3 py-1" key={item}>{item}</li>)}</ul>
      </header>
      <ProjectWalkthrough slug={study.slug} />
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["The problem", study.problem], ["What I built", study.role], ["The design decision", study.decision], ["Limitations", study.limitation],
        ].map(([title, body]) => (
          <section key={title} className={study.slug === "structure-x"
            ? "liquid-glass rounded-3xl p-5 sm:p-6"
            : "rounded-2xl border border-current/15 bg-[var(--glass-bg-strong)] p-4 sm:p-5"}>
            <h2 className="text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-relaxed">{body}</p>
            {title === "What I built" && <p className="mt-3 text-xs font-semibold">{study.team}</p>}
          </section>
        ))}
      </div>
      {study.slug === "structure-x" ? (
        <StructureArchitecture repo={study.repo} evidence={study.evidence} />
      ) : (
        <>
          <ArchitectureExplorer slug={study.slug} />
          <section className="space-y-3">
            <h2 className="text-2xl font-bold">Project evidence</h2>
            <ul className="space-y-2">{study.evidence.map(({ href, label }) => <li key={href}><a className="text-sm font-semibold underline underline-offset-4" href={href}>{label}</a></li>)}</ul>
          </section>
        </>
      )}
    </article>
  );
}
