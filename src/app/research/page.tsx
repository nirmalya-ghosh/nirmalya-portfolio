import type { Metadata } from "next";
import Link from "next/link";
import { ResearchComparison } from "@/components/ResearchComparison";

export const metadata: Metadata = {
  title: "Research, Security & Engineering Notes · Nirmalya Ghosh",
  description: "FPGA literature review, NASA responsible-disclosure recognition, and technical notes from selected engineering projects.",
};

const notes = [
  {
    id: "risk-fusion", title: "What a risk score explains",
    body: "Structure-X combines four normalized signals: anomaly, failure probability, environmental risk, and degradation. Two receive 30% weights and two receive 20%. The sample’s contribution bars explain the arithmetic behind the visible score. In the actual prototype, SHAP addresses a separate question by estimating how input features influence a model prediction. Keeping those layers distinct gives an operator more context when reviewing a result.",
    takeaway: "Show the inputs, the score calculation, and the model explanation together. Validate the model separately on data representative of the intended use.",
    href: "/projects/structure-x", link: "Try the risk scenario",
  },
  {
    id: "forecast-evaluation", title: "What R² can tell you about a forecast",
    body: "The AadhaarInsight Pro submission reports an R² of 0.53. That number summarizes fit for the reported evaluation. For a forecast, I would also preserve time order, evaluate a seasonal or last-period baseline on the same holdout, and report error by geography. Checking subgroup error makes it easier to see when a single headline number conceals an uneven result.",
    takeaway: "Report the time window, the baseline, and errors in the original units alongside a model score.",
    href: "/projects/aadhaarinsight-pro", link: "Open the evaluation evidence",
  },
  {
    id: "mobile-overflow", title: "How an off-screen animation broke mobile layout",
    body: "A section’s horizontal entrance animation extended the document width before the visitor reached it. The fixed navigation followed the wider viewport and was clipped on narrower screens. The fix removed horizontal offset at smaller breakpoints, constrained the main content, and checked the navigation and passkey dialog at multiple screen widths.",
    takeaway: "Check document width before hydration, after animation, and while an overlay is open. A screenshot of the first fold can miss the element that caused the overflow.",
    href: "https://github.com/nirmalya-ghosh/nirmalya-portfolio/commit/4c9183434d4b0a5458b73f96b59056715df7eaf5",
    link: "Read the mobile layout changes",
  },
];

export default function ResearchPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-10">
      <header className="space-y-3">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Research & engineering notes</h1>
        <p className="max-w-2xl text-lg">Hardware-aware machine learning, responsible disclosure, and design decisions from my projects.</p>
      </header>
      <section id="fpga-review" aria-labelledby="fpga-title" className="scroll-mt-28 space-y-4">
        <h2 id="fpga-title" className="text-2xl font-bold">FPGA-based CNN acceleration</h2>
        <div className="rounded-2xl border border-current/15 bg-[var(--glass-bg-strong)] p-4 sm:p-6">
          <p className="text-sm font-semibold">Nirmalya Ghosh (first author) · Accepted for oral presentation · AISIGH–SD 2026 · Paper 1328</p>
          <h3 className="mt-2 text-lg font-bold">A Review of FPGA-Based CNN Acceleration for Low-Latency Real-Time Object Detection in UAVs</h3>
          <p className="mt-3 text-sm leading-relaxed">This review examines how quantization, parallel execution and memory movement influence the speed and hardware cost of CNN inference on FPGAs. It focuses on the practical trade-offs facing real-time onboard vision systems.</p>
          <a className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
            href="https://www.aisigh-sd.co.in/">Conference details</a>
        </div>
        <ResearchComparison />
      </section>
      <section id="security-research" aria-labelledby="security-title" className="scroll-mt-28 space-y-3">
        <h2 id="security-title" className="text-2xl font-bold">Responsible security research</h2>
        <p className="max-w-2xl leading-relaxed">NASA’s Office of the Chief Information Officer recognized my independent research and responsible reporting through its Vulnerability Disclosure Policy in June 2026.</p>
        <Link className="text-sm font-semibold underline underline-offset-4" href="/achievements#recognition">Read the NASA Letter of Recognition</Link>
      </section>
      <section id="contributions" aria-labelledby="contributions-title" className="scroll-mt-28 space-y-3">
        <h2 id="contributions-title" className="text-2xl font-bold">Public repository contributions</h2>
        <p className="max-w-2xl leading-relaxed">My merged PR set out PRANSETU’s offline SOS states, localization contract, and testing strategy before the Android implementation.</p>
        <a className="text-sm font-semibold underline underline-offset-4" href="https://github.com/nirmalya-ghosh/PRANSETU-sih-26/pull/1">View the merged architecture PR</a>
      </section>
      <section id="technical-notes" aria-labelledby="notes-title" className="scroll-mt-28 space-y-4">
        <h2 id="notes-title" className="text-2xl font-bold">Technical notes</h2>
        {notes.map((note) => <article key={note.id} id={note.id} className="scroll-mt-28 space-y-3 rounded-2xl border border-current/15 bg-[var(--glass-bg-strong)] p-4 sm:p-5">
          <h3 className="text-lg font-bold">{note.title}</h3>
          <p className="text-sm leading-relaxed">{note.body}</p>
          <p className="text-sm font-medium">{note.takeaway}</p>
          <Link className="text-sm font-semibold underline underline-offset-4" href={note.href}>{note.link}</Link>
        </article>)}
      </section>
    </article>
  );
}
