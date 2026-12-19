import Link from "next/link";
import {notes} from "@/lib/notes";
export function Journal(){
 return <section id="journal" className="space-y-4">
   <div className="flex justify-between items-center flex-wrap gap-4"><h2 className="text-3xl font-bold tracking-tight">Engineering journal</h2><Link href="/writing">All six notes ↗</Link></div>
   {notes.slice(0,3).map(note=><Link key={note.id} href={"/writing#"+note.id} className="flex justify-between flex-wrap gap-2 border-t border-current/20 py-4 hover:underline"><strong>{note.title} ↗</strong><span className="text-sm">{note.tag}</span></Link>)}
 </section>
}