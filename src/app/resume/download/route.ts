import { resumeDownload } from "@/lib/showcase";

export async function GET() {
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
