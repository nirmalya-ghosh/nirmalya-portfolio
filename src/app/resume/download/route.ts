import { resumeDownload } from "@/lib/showcase";

import { readStore } from "@/lib/storage";

async function resumeSource(){
  const {content}=await readStore();
  const url=new URL(content.contact.resumeUrl || resumeDownload,"https://nirmalya-portfolio.vercel.app");
  return url.protocol==="https:" && url.pathname!=="/resume/download" ? url.href : resumeDownload;
}

export async function HEAD(){
  const src=await resumeSource();
  if(src!==resumeDownload)return new Response(null,{status:204});
  const pdf=await fetch(resumeDownload,{method:"HEAD",redirect:"error",signal:AbortSignal.timeout(4000)}).catch(()=>null);
  const modified=pdf?.ok && pdf.headers.get("last-modified");
  return new Response(null,{status:204,headers:modified?{"Last-Modified":modified}:{}});
}

export async function GET() {
  const src=await resumeSource();
  if(src!==resumeDownload)return Response.redirect(src);
  try {
    const pdf = await fetch(resumeDownload, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) });
    if (pdf.ok && pdf.headers.get("content-type")?.startsWith("application/pdf")) {
      return new Response(pdf.body, { headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="Nirmalya-Ghosh-Resume.pdf"',
        "Cache-Control": "public, max-age=300",
      } });
    }
  } catch {
    // Keep the public source available if the download proxy is unavailable.
  }
  return Response.redirect(resumeDownload);
}
