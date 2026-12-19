"use client";

import Image from "next/image";
import { InfrastructureDashboard } from "./InfrastructureDashboard";
import { useEffect, useState } from "react";
import { Activity, Radio } from "lucide-react";


const pulseExamples = [
  { name: "Normal", status: "Clear periodic signal", frequency: 1.2, noise: 0.08, amplitude: 1 },
  { name: "Low light", status: "Low signal strength · estimate withheld", frequency: 1.2, noise: 0.31, amplitude: 0.24 },
  { name: "Motion", status: "Motion interference · estimate withheld", frequency: 1.2, noise: 0.87, amplitude: 0.65 },
];

const delivery = [
  { name: "Save offline", phone: "SOS saved · no network", centre: "Awaiting a connection", detail: "The phone stores the request with its stable ID." },
  { name: "Sync", phone: "Server receipt recorded", centre: "New SOS in the queue", detail: "A reachable gateway sends the queued record to the backend." },
  { name: "Acknowledge", phone: "Operator acknowledged", centre: "Responder acknowledgment recorded", detail: "The user sees a distinct state once an operator acknowledges the request." },
];
const metrics = [
  { name: "Records", value: "5M+", detail: "Aggregate enrollment and update data analyzed in the submission." },
  { name: "Coverage", value: "36", detail: "Geographic units covered, as reported in the project README." },
  { name: "Forecast fit", value: "0.53 R²", detail: "Reported model result. Compare with a simple baseline on a time-based holdout before drawing operational conclusions." },
];

export function ProjectWalkthrough({ slug, compact = false }: { slug: string; compact?: boolean }) {
  if (slug === "structure-x") return <InfrastructureDashboard compact={compact} />;
  return <GeneralWalkthrough slug={slug} compact={compact} />;
}

function GeneralWalkthrough({ slug, compact }: { slug: string; compact: boolean }) {
  const [step, setStep] = useState(slug === "aadhaarinsight-pro" ? 2 : 0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step === 2) setPlaying(false);
      else setStep(step + 1);
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [playing, step]);
  const options = slug === "vitalis" ? pulseExamples
    : slug === "pransetu" ? delivery : metrics;
  const signal = pulseExamples[step];
  const points = Array.from({ length: 121 }, (_, index) => {
    const x = index / 120 * 480;
    const t = index / 20;
    const amplitude = Math.sin(t * Math.PI * 2 * signal.frequency) * signal.amplitude;
    const noise = (Math.sin(index * 1.7) * 0.7 + Math.cos(index * 0.45) * 0.55) * signal.noise;
    return `${x},${(45 - 25 * (amplitude + noise)).toFixed(2)}`;
  }).join(" ");
  const title = slug === "vitalis"
    ? "Signal quality lab" : slug === "pransetu" ? "Replay the offline SOS flow" : "Explore the reported results";
  return (
    <section id={compact ? "try-structure-x" : "walkthrough"} className="scroll-mt-28 liquid-glass rounded-3xl p-4 sm:p-6 space-y-4">
      <div className="flex items-center gap-3">
        <Activity aria-hidden="true" className="size-5 shrink-0 text-blue-600 dark:text-sky-400" />
        <h2 className="text-xl sm:text-2xl font-bold">{title}</h2>
      </div>
      {slug === "vitalis" && (
        <p className="text-sm leading-relaxed">This separate design experiment shows when a future rPPG interface could withhold a reading. Switch conditions to compare six seconds of synthetic data.</p>
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Walkthrough options">
        {options.map((option, index) => (
          <button key={option.name} type="button" aria-pressed={step === index} onClick={() => { setPlaying(false); setStep(index); }}
            className={`min-h-11 rounded-full px-3 text-xs font-semibold ${step === index ? "bg-blue-700 text-white" : "liquid-pill"}`}>
            {compact && index === 1 ? "Simulate a sensor anomaly" : option.name}
          </button>
        ))}
      </div>
      {!compact && slug === "pransetu" && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => {
            if (playing) setPlaying(false);
            else { setStep(0); setPlaying(true); }
          }} className="liquid-pill min-h-11 rounded-full px-3 text-xs font-semibold">
            {playing ? "Stop guided replay" : "Play guided replay (45 sec)"}
          </button>
          <label className="flex min-w-0 items-center gap-2 text-xs">
            Step {step + 1} of {options.length}
            <input type="range" aria-label="Replay step" min={0} max={options.length - 1} value={step}
              className="max-w-24" onChange={(event) => { setPlaying(false); setStep(Number(event.target.value)); }} />
          </label>
        </div>
      )}
      <div aria-live="polite" className="space-y-3">
        {slug === "vitalis" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ["Capture", ["Steady", "Dim lighting", "Movement"][step]],
                ["Trace", ["Periodic", "Weak", "Distorted"][step]],
                ["Display", step ? "Withheld" : "72 cycles/min"],
              ].map(([label,value]) => (
                <div key={label} className="rounded-xl border border-white/50 bg-white/15 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider">{label}</p>
                  <p className="mt-1 font-bold">{value}</p>
                </div>
              ))}
            </div>
            <svg role="img" aria-label={`Synthetic pulse trace under ${signal.name.toLowerCase()} conditions`}
              viewBox="0 0 480 90" className="w-full rounded-xl border border-white/50 bg-white/20 text-[light-dark(#07534c,#99f6e4)]">
              {Array.from({length: 7}, (_,i) => <path key={i} d={`M${i*80} 0v90`} stroke="currentColor" opacity=".15" />)}
              <path d="M0 45H480" stroke="currentColor" opacity=".2" />
              <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <div className="flex justify-between text-xs">{[0,1,2,3,4,5,6].map(t => <span key={t}>{t}s</span>)}</div>
            <p className="font-semibold">{signal.status}</p>
            <p className="text-sm leading-relaxed">{[
              "The simulated wave repeats 1.2 times per second. The interface can display its frequency.",
              "The wave is faint relative to the noise. The interface prompts the user to move into even lighting and try again.",
              "Movement obscures the repeating pattern. The interface asks the user to steady the camera before retrying.",
            ][step]}</p>
            <p className="text-xs opacity-80">Synthetic waveform. No camera access or biometric data is used.</p>
          </>
        ) : slug === "pransetu" ? (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              {[["Citizen phone", delivery[step].phone], ["Operations centre", delivery[step].centre]].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-current/15 p-4">
                  <Radio aria-hidden="true" className="mb-2 size-4 text-blue-600 dark:text-sky-400" />
                  <p className="text-xs opacity-75">{label}</p><p className="mt-1 font-semibold">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-sm">{delivery[step].detail}</p>
            <p className="text-xs opacity-80">Re-created walkthrough based on the documented delivery states. No SOS is transmitted.</p>
          </>
        ) : (
          <>
            <p className="text-sm"><strong className="mr-2 text-2xl">{metrics[step].value}</strong>{metrics[step].detail}</p>
            {step === 2 && (
              <figure className="space-y-2">
                <a href="/projects/aadhaarinsight-pro/enrollment-forecast.png" aria-label="Open the original enrollment forecast chart">
                  <Image src="/projects/aadhaarinsight-pro/enrollment-forecast.png"
                    alt="Enrollment forecast chart from the AadhaarInsight Pro submission"
                    width={2081} height={1031} sizes="(max-width: 768px) 90vw, 840px"
                    className="h-auto w-full rounded-xl bg-white" />
                </a>
                <figcaption className="text-xs opacity-80">Original forecast chart from the submission. Tap to view full size.</figcaption>
              </figure>
            )}
          </>
        )}
      </div>
    </section>
  );
}
