"use client";

import { useState } from "react";

const research = [
  {
    name: "hls4ml streaming CNN", task: "SVHN image classification; streaming, all-on-chip design",
    latency: "5 μs reported inference latency",
    throughput: "Initiation interval reported as comparable to latency for the showcased configuration",
    cost: "Under 10% FPGA resources as summarized in the paper; see its resource tables for device and design breakdown",
    source: "https://doi.org/10.1088/2632-2153/ac0ea1",
  },
  {
    name: "YOLOv5n host–FPGA design", task: "INT8 object detection on Xilinx Zynq-7100 at 200 MHz",
    latency: "24.617 ms FPGA-side; 36.686 ms end to end for a single frame",
    throughput: "27.2 frames per second at system level",
    cost: "8.536 W reported on-chip power. See the paper for the resource breakdown",
    source: "https://doi.org/10.3390/electronics15112442",
  },
];
const views = ["Latency", "Throughput", "Hardware cost"] as const;

export function ResearchComparison() {
  const [view, setView] = useState<(typeof views)[number]>("Latency");
  const field = view === "Latency" ? "latency" : view === "Throughput" ? "throughput" : "cost";
  return (
    <section className="space-y-4 rounded-2xl border border-current/15 bg-[var(--glass-bg-strong)] p-4 sm:p-6">
      <h3 className="text-xl font-bold">Read FPGA benchmarks in context</h3>
      <div role="group" aria-label="Benchmark metric" className="flex flex-wrap gap-2">
        {views.map((metric) => <button key={metric} type="button" aria-pressed={view === metric} onClick={() => setView(metric)}
          className={`min-h-11 rounded-full px-3 text-sm font-semibold ${view === metric ? "bg-blue-700 text-white" : "liquid-pill"}`}>{metric}</button>)}
      </div>
      <div aria-live="polite" className="grid gap-3 sm:grid-cols-2">
        {research.map((paper) => (
          <article key={paper.name} className="space-y-2 rounded-xl border border-current/15 p-3">
            <h4 className="font-bold">{paper.name}</h4>
            <p className="text-xs opacity-80">{paper.task}</p>
            <p className="text-sm font-semibold">{paper[field]}</p>
            <a className="text-xs underline underline-offset-4" href={paper.source}>Read the paper</a>
          </article>
        ))}
      </div>
      <p className="text-xs leading-relaxed opacity-80">Illustrative literature examples. The tasks, hardware, and measurement boundaries differ, so the values should be interpreted within each setup.</p>
    </section>
  );
}
