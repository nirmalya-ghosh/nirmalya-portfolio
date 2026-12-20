import { portfolioSeo } from "@/lib/portfolioSeo";
import {notes} from "@/lib/notes";
export const metadata = portfolioSeo("/writing", "Engineering journal | Nirmalya Ghosh", "Nirmalya Ghosh writes about offline alerts, risk scores and preventing overspending when approvals happen concurrently.");
export default function Writing(){
 return <div className="mx-auto max-w-3xl space-y-8">
  <h1 className="text-4xl font-bold tracking-tight">Engineering journal</h1>
  <nav aria-label="Articles" className="grid gap-3 text-sm font-semibold">{notes.map(n=><a key={n.id} href={"#"+n.id}>{n.title} ↓</a>)}</nav>
  {notes.map(n=><article key={n.id} id={n.id} className="liquid-glass rounded-3xl p-6 sm:p-10 space-y-5 leading-7">
    <p className="text-xs font-bold uppercase tracking-widest">{n.tag}</p>
    <h2 className="text-3xl tracking-tight font-bold">{n.title}</h2>
    <p className="font-semibold">{n.question}</p><p>{n.text}</p>
    <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">{n.stages.map((step,i)=><li key={step} className="rounded-xl bg-white/15 p-3"><span className="block font-mono text-xs mb-2">0{i+1}</span>{step}</li>)}</ol>
    <p>{n.lesson}</p><a className="inline-block underline underline-offset-4 font-semibold" href={n.href}>{n.label} ↗</a>
  </article>)}
 </div>
}