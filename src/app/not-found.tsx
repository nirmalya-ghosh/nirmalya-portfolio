import Link from "next/link";
export default function NotFound(){
 return <section className="liquid-glass mx-auto max-w-2xl p-10 rounded-3xl text-center space-y-6">
  <p className="route-mark inline-block text-7xl font-bold tracking-tight">404</p>
  <h1 className="text-3xl font-bold">This page couldn’t be found.</h1>
  <p>Try the project archive or head back to Nirmalya’s portfolio.</p>
  <div className="flex justify-center flex-wrap gap-4"><Link className="liquid-glass-blue rounded-full px-5 py-3" href="/projects">Explore projects</Link><Link className="liquid-pill rounded-full px-5 py-3" href="/">Home</Link></div>
 </section>
}