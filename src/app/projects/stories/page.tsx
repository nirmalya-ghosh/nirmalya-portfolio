import { portfolioSeo } from "@/lib/portfolioSeo";
import Link from "next/link";
import { ProjectCover } from "@/components/ProjectCover";
import { getCaseStudy } from "@/lib/showcase";

export const metadata = portfolioSeo("/projects/stories", "Three engineering decisions | Nirmalya Ghosh", "See how Nirmalya Ghosh designed PRANSETU, StructureX and Vitalis to communicate uncertainty when evidence is incomplete.");

export default function Stories(){
  return <article className="mx-auto max-w-4xl">
    <Link href="/#selected-work" className="font-semibold">← Featured Work</Link>
    <h1 className="my-6 text-4xl font-bold tracking-tight">Three engineering decisions</h1>
    <p>What should an interface tell someone when the evidence is incomplete?</p>
    <div className="story-stack py-8">
      {["pransetu","structure-x","vitalis"].map((slug,i)=>{
        const study=getCaseStudy(slug)!;
        return <section key={slug} className="story-panel rounded-3xl border border-white/40 p-5 shadow-xl sm:p-8" style={{top:100+42*i}}>
          <h2 className="mb-4 text-lg font-bold">0{i+1} · {study.title}</h2>
          <div className="grid items-center gap-6 sm:grid-cols-2">
            <ProjectCover shared slug={slug} large />
            <div>
              <h3 className="mb-3 text-2xl font-bold">{["Save before sending","Show the components","Withhold a weak reading"][i]}</h3>
              <p className="text-sm leading-relaxed">{study.decision}</p>
              <Link prefetch className="mt-4 inline-block font-semibold underline" href={"/projects/"+slug}>Explore case study ↗</Link>
            </div>
          </div>
        </section>
      })}
    </div>
    <Link href="/projects" className="font-semibold">All projects ↗</Link>
  </article>
}
