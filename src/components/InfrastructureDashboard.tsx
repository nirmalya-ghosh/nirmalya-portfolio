"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Activity, ArrowUpRight, ClipboardCheck, ScanLine } from "lucide-react";

const scenarios = [
  { name: "Normal", values: [12, 10, 15, 10], readings: [0.8, 82, 26], status: "Low", color: "#5eead4",
    insight: "No single signal dominates. Anomaly and failure signals together account for just over half the score.",
    action: "Save these readings as a reference for the next scheduled inspection." },
  { name: "Sensor anomaly", values: [94, 68, 31, 43], readings: [5.6, 107, 28], status: "Warning", color: "#fcd34d",
    insight: "Deck vibration rises sharply in this example. The anomaly signal accounts for the largest increase over baseline.",
    action: "Check the deck sensor mount and calibration. Compare readings with a second instrument before attributing the spike to damage." },
  { name: "Combined stress", values: [90, 87, 88, 75], readings: [5.1, 315, 46], status: "Critical", color: "#fda4af",
    insight: "All four signals rise above baseline. Environmental risk and degradation add 32.6 points alongside the anomaly and failure signals.",
    action: "Escalate to a structural engineer for urgent assessment. Include the cable strain history and deck vibration records." },
];
const signals = ["Anomaly", "Failure probability", "Environmental risk", "Degradation"];
const weights = [0.3, 0.3, 0.2, 0.2];
const sensors = [
  { label: "Deck vibration", unit: "mm/s", x: 235, y: 153 },
  { label: "Cable strain", unit: "µε", x: 354, y: 91 },
  { label: "Tower temperature", unit: "°C", x: 402, y: 49 },
];

function Bridge({ selected, color }: { selected: number; color: string }) {
  const grid = useId();
  return (
    <svg viewBox="0 0 540 226" className="w-full" role="img" aria-label={`Bridge digital twin highlighting ${sensors[selected].label}`}>
      <defs>
        <pattern id={grid} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#254461" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect width="540" height="226" fill={`url(#${grid})`} />
      {Array.from({length: 8}, (_, i) => <path key={i} d={`M0 ${185+i*5}h540`} stroke="#16425c" strokeDasharray="58 9 21 4" strokeDashoffset={i*17} />)}
      {[138,402].map(x => (
        <g key={x} stroke="#67e8f9">
          {Array.from({length: 10}, (_, i) => (
            <path key={i} d={`M${x-24-i*11} 150 L${x} ${68-i*4} L${x+24+i*11} 150`} fill="none" strokeOpacity=".65" />
          ))}
          <path d={`M${x-17} 199l13 -174h8l13 174h-10l-7 -124l-7 124z`} fill="#145476" />
          <rect x={x-23} y="196" width="46" height="8" rx="2" fill="#103552" />
        </g>
      ))}
      <path d="M0 149H540V162H0Z" fill="#125271" stroke="#67e8f9" />
      <path d="M0 155H540" stroke="white" strokeDasharray="11 6" />
      {sensors.map(({x,y,label}, i) => (
        <g key={label} transform={`translate(${x},${y})`} fill={selected === i ? color : "#a5f3fc"}>
          {selected === i && <circle r="24" opacity=".22" />}
          <circle r="13" stroke="#061427" strokeWidth="2" />
          <text y="5" textAnchor="middle" fontSize="15" fontWeight="bold" fill="#061427">{i+1}</text>
        </g>
      ))}
    </svg>
  );
}

export function InfrastructureDashboard({ compact }: { compact: boolean }) {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState(0);
  const scenario = scenarios[step];
  const points = scenario.values.map((v,i) => v * weights[i]);
  const score = points.reduce((a,b) => a+b,0);
  const changes = points.map((v,i) => v - scenarios[0].values[i] * weights[i]);
  const driver = changes.indexOf(Math.max(...changes));
  const sensor = sensors[selected];
  const panel = "rounded-2xl border border-slate-700 bg-[#0c1e34] p-4";
  return (
    <section id={compact ? "try-structure-x" : "walkthrough"} aria-label="Structure-X" className="scroll-mt-28 space-y-4 rounded-3xl bg-[#061325] p-4 text-slate-100 sm:p-6">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300">
        <Activity size={16} /> StructureX · Simulation
      </div>
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Infrastructure Risk Dashboard</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Bridge scenario">
        {scenarios.map(({name},i) => <button type="button" key={name} aria-pressed={step===i}
          onClick={() => { setStep(i); setSelected(i===2 ? 1 : 0); }}
          className="min-h-11 rounded-xl border border-slate-600 px-3 text-sm font-semibold hover:border-cyan-300 aria-pressed:bg-cyan-300 aria-pressed:text-slate-950">{name}</button>)}
      </div>
      <div className="grid gap-3 md:grid-cols-[1.5fr_1fr]">
        <div className={panel}>
          <h3 className="flex items-center gap-2 font-semibold"><ScanLine size={18} className="text-cyan-300" /> Coastal bridge digital twin</h3>
          <Bridge selected={selected} color={scenario.color} />
          <div className="grid gap-1 sm:grid-cols-3" role="group" aria-label="Highlight a sensor">
            {sensors.map(({label,unit},i) => <button type="button" key={label} aria-pressed={selected===i} onClick={() => setSelected(i)}
              className="flex min-h-11 items-center justify-between rounded-lg border border-slate-600 p-2 text-left text-xs text-slate-300 hover:border-cyan-300 aria-pressed:border-cyan-300 aria-pressed:bg-cyan-300/10 sm:block">
              {i+1}. {label}<strong className="block text-sm text-white">{scenario.readings[i]} {unit}</strong>
            </button>)}
          </div>
          <p className="mt-3 text-xs text-slate-300" aria-live="polite">{sensor.label} baseline · {scenarios[0].readings[selected]} {sensor.unit}</p>
        </div>
        <div className={panel} aria-live="polite">
          <h3 className="font-semibold">Risk score</h3>
          <svg viewBox="0 0 200 117" className="mx-auto max-w-48" aria-hidden="true">
            <path d="M16 99a84 84 0 0 1 168 0" stroke="#263d58" strokeWidth="12" strokeLinecap="round" fill="none" />
            <path d="M16 99a84 84 0 0 1 168 0" stroke={scenario.color} strokeWidth="12" strokeLinecap="round" fill="none"
              pathLength="100" strokeDasharray={`${score} 100`} className="motion-safe:transition-all motion-safe:duration-500" />
            <text x="100" y="82" textAnchor="middle" fill="white" fontSize="36" fontWeight="bold">{score.toFixed(1)}</text>
            <text x="100" y="105" textAnchor="middle" fill={scenario.color} fontSize="15">{scenario.status}</text>
          </svg>
          <p className="mb-4 text-center text-xs text-slate-300">
            <span className="sr-only">{score.toFixed(1)} of 100, {scenario.status}. </span>
            {step ? `+${(score-11.6).toFixed(1)} points vs. normal` : "Baseline · 11.6 out of 100"}
          </p>
          {signals.map((label,i) => <div key={label} className="mt-2 flex items-center gap-2 text-xs">
            <svg viewBox="0 0 24 24" className="size-5 shrink-0 -rotate-90" aria-hidden="true">
              <circle cx="12" cy="12" r="9" fill="none" stroke="#31465c" strokeWidth="4" />
              <circle cx="12" cy="12" r="9" fill="none" stroke={scenario.color} strokeWidth="4" pathLength="100" strokeDasharray={`${scenario.values[i]} 100`} />
            </svg>
            {label}<strong className="ml-auto whitespace-nowrap tabular-nums">{points[i].toFixed(1)} / {weights[i]*100}</strong>
          </div>)}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={panel}>
          <h3 className="font-semibold text-cyan-200">What drives the score?</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-200">{scenario.insight}</p>
          {step > 0 && <p className="mt-2 text-sm text-cyan-200">
            Largest change ? {signals[driver]} adds {changes[driver].toFixed(1)} points over normal.
          </p>}
          <details className="mt-3 text-xs text-slate-300">
            <summary className="cursor-pointer text-cyan-200">Show weighted calculation</summary>
            {signals.map((label,i) => <p key={label} className="mt-2">{label} · {scenario.values[i]} × {weights[i]} = {points[i].toFixed(1)}</p>)}
          </details>
        </div>
        <div className={panel}>
          <h3 className="flex items-center gap-2 font-semibold" style={{color:scenario.color}}><ClipboardCheck size={17} /> Maintenance priority</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-200">{scenario.action}</p>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-slate-300">Illustrative readings and model outputs are preset together. The dashboard explains StructureX’s weighted score without running live AI inference or SHAP. Maintenance examples are for demonstration only.</p>
      {compact && <Link href="/projects/structure-x" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-200">Explore the case study <ArrowUpRight size={16} /></Link>}
    </section>
  );
}
