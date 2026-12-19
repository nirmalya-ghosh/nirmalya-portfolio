import { Activity, ArrowDown, ArrowUpRight, ChartSpline, Database, FileCode2, GitBranch, Network, Trophy } from "lucide-react";
import type { EvidenceLink } from "@/lib/showcase";

const models = [
  { icon: Activity, name: "Autoencoder", task: "Detect anomalies", detail: "Flags unusual readings when the network struggles to reconstruct the input.", file: "autoencoder" },
  { icon: ChartSpline, name: "LSTM", task: "Track deterioration", detail: "Uses sequences of measurements to estimate degradation and failure probability.", file: "lstm_model" },
  { icon: GitBranch, name: "XGBoost", task: "Estimate environmental risk", detail: "Combines structural and environmental features using an ensemble of decision trees.", file: "xgboost_model" },
];

const resources = [
  { icon: Trophy, title: "Echelon 2026", text: "Explore Team Decoders’ winning submission." },
  { icon: FileCode2, title: "Analysis test", text: "See how a test request exercises the analysis API." },
  { icon: Database, title: "Sample data", text: "Generate a CSV of simulated sensor readings." },
];

export function StructureArchitecture({ repo, evidence }: { repo: string; evidence: EvidenceLink[] }) {
  const source = repo + "/blob/main/StructureX/backend/";
  const card = "group rounded-xl border border-white/45 bg-white/15 p-4 transition-colors hover:border-current/60 focus-visible:outline-current";
  const arrow = <ArrowUpRight aria-hidden size={17} className="ml-auto shrink-0 text-[var(--text-primary)]" />;
  const connector = <ArrowDown aria-hidden className="mx-auto my-2 text-[var(--text-primary)]" size={20} />;
  return (
    <div id="architecture" className="scroll-mt-28 liquid-glass rounded-3xl p-4 text-[var(--text-primary)] sm:p-6">
      <section aria-labelledby="system-heading">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--text-primary)]"><Network size={17} /> System architecture</p>
        <h2 id="system-heading" className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">From sensor readings to a risk score</h2>
        <p className="mb-5 mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">The Python backend combines four signals from three models. Open any stage to inspect its implementation on GitHub.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <a className={card} href={source+"data/validation.py"}>
            <h3 className="flex items-center gap-2 font-semibold"><span className="text-[var(--text-primary)]">01</span> Validate telemetry {arrow}</h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">Check simulated or uploaded measurements before analysis.</p>
          </a>
          <a className={card} href={source+"features/engineering.py"}>
            <h3 className="flex items-center gap-2 font-semibold"><span className="text-[var(--text-primary)]">02</span> Prepare features {arrow}</h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">Turn validated readings into inputs for the three models.</p>
          </a>
        </div>
        {connector}
        <div className="grid gap-3 md:grid-cols-3">
          {models.map(({icon: Icon, name, task, detail, file}) => (
            <a key={name} href={source+"models/"+file+".py"} className={card}>
              <h3 className="flex items-center gap-2 font-semibold text-[var(--text-primary)]"><Icon size={19} />{name}{arrow}</h3>
              <p className="mt-3 text-sm font-bold">{task}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{detail}</p>
            </a>
          ))}
        </div>
        {connector}
        <a className="block rounded-xl border border-white/60 bg-white/20 p-4 hover:border-current" href={source+"risk/fusion.py"}>
          <h3 className="flex items-center font-semibold">Weighted risk score · 0–100 {arrow}</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["Anomaly", "Failure probability", "Environmental risk", "Degradation"].map((label,i) => (
              <div key={label} className="text-xs text-[var(--text-secondary)]"><strong className="block text-xl text-[var(--text-primary)]">{i<2 ? 30 : 20}%</strong>{label}</div>
            ))}
          </div>
        </a>
        <a href={source+"explainability/shap_engine.py"} className="mt-4 block rounded-lg border-l-2 border-current/40 bg-white/15 p-4">
          <h3 className="flex items-center font-semibold text-[var(--text-primary)]">What does SHAP explain? {arrow}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">SHAP shows which features push the XGBoost prediction up or down. The percentages above show how much weight each signal carries in the final score.</p>
        </a>
      </section>
      <section className="mt-6 border-t border-current/15 pt-5">
        <h2 className="mb-3 text-xl font-bold">Project evidence</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {resources.map(({icon: Icon,title,text},i) => (
            <a key={title} href={evidence[i].href} className={card}>
              <div className="flex items-center"><Icon size={20} />{arrow}</div>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{text}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
