"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, ArrowRight, Radio } from "lucide-react";
import { getCaseStudy } from "@/lib/showcase";

const scenarios = [
  { name: "Normal", values: [0.12, 0.1, 0.15, 0.1] },
  { name: "Sensor anomaly", values: [0.94, 0.68, 0.31, 0.43] },
  { name: "Combined stress", values: [0.9, 0.87, 0.88, 0.75] },
];
const weights = [0.3, 0.3, 0.2, 0.2];
const signals = ["Anomaly", "Failure probability", "Environmental risk", "Degradation"];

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
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step === 2) setPlaying(false);
      else setStep(step + 1);
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [playing, step]);
  const options = slug === "structure-x" ? scenarios : slug === "vitalis" ? pulseExamples
    : slug === "pransetu" ? delivery : metrics;
  const contribution = scenarios[step].values.map((value, index) => value * weights[index] * 100);
  const score = contribution.reduce((sum, value) => sum + value, 0);
  const category = score <= 40 ? "Safe" : score <= 70 ? "Warning" : "Critical";
  const signal = pulseExamples[step];
  const points = Array.from({ length: 121 }, (_, index) => {
    const x = index / 120 * 480;
    const t = index / 20;
    const amplitude = Math.sin(t * Math.PI * 2 * signal.frequency) * signal.amplitude;
    const noise = (Math.sin(index * 1.7) * 0.7 + Math.cos(index * 0.45) * 0.55) * signal.noise;
    return `${x},${(45 - 25 * (amplitude + noise)).toFixed(2)}`;
  }).join(" ");
  const title = slug === "structure-x" ? "Run a Structure-X scenario" : slug === "vitalis"
    ? "Explore signal quality" : slug === "pransetu" ? "Replay the offline SOS flow" : "Explore the reported results";
  return (
    <section id={compact ? "try-structure-x" : "walkthrough"} className="scroll-mt-28 rounded-3xl border border-current/15 bg-[var(--glass-bg-strong)] p-4 sm:p-6 space-y-4">
      <div className="flex items-center gap-3">
        <Activity aria-hidden="true" className="size-5 shrink-0 text-blue-600 dark:text-sky-400" />
        <h2 className="text-xl sm:text-2xl font-bold">{title}</h2>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Walkthrough options">
        {options.map((option, index) => (
          <button key={option.name} type="button" aria-pressed={step === index} onClick={() => { setPlaying(false); setStep(index); }}
            className={`min-h-11 rounded-full px-3 text-xs font-semibold ${step === index ? "bg-blue-700 text-white" : "liquid-pill"}`}>
            {compact && index === 1 ? "Simulate a sensor anomaly" : option.name}
          </button>
        ))}
      </div>
      {!compact && (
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
        {slug === "structure-x" ? (
          <>
            <p className="text-sm font-semibold"><strong className="text-3xl tabular-nums">{score.toFixed(1)}</strong> / 100 <span className="ml-2">{category}</span></p>
            <div className="grid gap-2 sm:grid-cols-2">
              {signals.map((name, index) => (
                <div key={name}>
                  <p className="flex justify-between gap-2 text-xs"><span>{name}</span><span>{contribution[index].toFixed(1)} pts</span></p>
                  <meter aria-label={name} className="w-full" min={0} max={weights[index] * 100} value={contribution[index]} />
                </div>
              ))}
            </div>
            <p className="text-xs leading-relaxed opacity-80">
              Synthetic model inputs are passed through the project’s published weighting formula. The bars show risk-score contributions.
            </p>
          </>
        ) : slug === "vitalis" ? (
          <>
            <p className="text-sm font-semibold">{signal.status}</p>
            <svg role="img" aria-label={`Synthetic pulse trace under ${signal.name.toLowerCase()} conditions`}
              viewBox="0 0 480 90" className="w-full rounded-xl border border-current/15 text-blue-600 dark:text-sky-400">
              <path d="M0 45H480" stroke="currentColor" opacity=".2" />
              <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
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
      {compact && <Link href="/projects/structure-x" className="inline-flex items-center gap-2 text-sm font-semibold">Explore the case study <ArrowRight aria-hidden="true" className="size-4" /></Link>}
    </section>
  );
}

export function ArchitectureExplorer({ slug }: { slug: string }) {
  const [selected, setSelected] = useState(0);
  const item = getCaseStudy(slug);
  if (!item) return null;
  const stage = item.stages[selected];
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold">System architecture</h2>
      <ol className="grid gap-2 sm:grid-cols-3" aria-label="Architecture stages">
        {item.stages.map((part, index) => (
          <li key={part.title}>
            <button type="button" aria-pressed={index === selected} onClick={() => setSelected(index)}
              className={`min-h-12 w-full rounded-xl px-3 text-sm font-semibold ${index === selected ? "bg-blue-700 text-white" : "liquid-pill"}`}>
              {index + 1}. {part.title}
            </button>
          </li>
        ))}
      </ol>
      <dl aria-live="polite" className="grid gap-3 rounded-2xl border border-current/15 bg-[var(--glass-bg-strong)] p-4 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Input</dt><dd>{stage.input}</dd></div>
        <div><dt className="font-semibold">Output</dt><dd>{stage.output}</dd></div>
        <div className="sm:col-span-2"><a className="font-semibold underline underline-offset-4" href={`${item.repo}/blob/main/${stage.path}`}>See how this works on GitHub</a></div>
      </dl>
    </section>
  );
}
