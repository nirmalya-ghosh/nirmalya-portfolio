import {caseStudies} from "@/lib/showcase";
export default function sitemap(){
 return ["","/recruiter","/writing","/research","/achievements","/projects","/projects/stories",...caseStudies.map(s=>"/projects/"+s.slug)].map(path=>({url:"https://nirmalya-portfolio.vercel.app"+path}))
}