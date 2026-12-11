"use client";

import React from "react";
import {
  Brain,
  Code2,
  Compass,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { QuickFactItem } from "@/types/portfolio";
import { EditorialHeading } from "./EditorialHeading";
import { LiquidCard } from "./LiquidCard";
import { RevealBlock } from "./ScrollReveal";
import { usePortfolio } from "./PortfolioProvider";

const FACT_ICON_CONFIG: Record<
  NonNullable<QuickFactItem["icon"]>,
  { Icon: React.ComponentType<{ className?: string }>; badge: string }
> = {
  location: {
    Icon: MapPin,
    badge: "bg-sky-500/15 text-sky-400 border border-sky-400/25",
  },
  focus: {
    Icon: ShieldCheck,
    badge: "bg-violet-500/15 text-violet-400 border border-violet-400/25",
  },
  languages: {
    Icon: Code2,
    badge: "bg-amber-500/15 text-amber-400 border border-amber-400/25",
  },
  availability: {
    Icon: Sparkles,
    badge: "bg-emerald-500/15 text-emerald-400 border border-emerald-400/25",
  },
  mindset: {
    Icon: Brain,
    badge: "bg-blue-500/15 text-blue-400 border border-blue-400/25",
  },
  lifestyle: {
    Icon: Compass,
    badge: "bg-cyan-500/15 text-cyan-400 border border-cyan-400/25",
  },
};

export function AboutSection() {
  const { content, auth, editMode, theme } = usePortfolio();

  const eyebrow = content.sectionCopy?.aboutEyebrow || "ABOUT ME";
  const heading = content.sectionCopy?.aboutHeading || "Beyond the ordinary.";
  const aboutLead =
    content.aboutLead ||
    "Curious by nature, driven by logic, and always exploring what's possible.";
  const paragraphs = content.aboutParagraphs || [];
  const highlights = content.aboutHighlights || [];
  const quickFacts = content.quickFacts || [];

  return (
    <section id="about" className="space-y-6">
      <RevealBlock variant="clip-up">
        <LiquidCard className="p-6 sm:p-10 space-y-7" tilt={false}>
          {/* Header Row */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-400">
                {eyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.08] mt-1.5">
                <EditorialHeading text={heading} />
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {auth.authenticated && editMode && (
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("ng:open-studio", { detail: { tab: "Hero & Bio" } })
                    )
                  }
                  className="px-2.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow transition"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit About</span>
                </button>
              )}
              <span className="liquid-pill px-3.5 py-1.5 rounded-full text-xs font-medium text-emerald-400 inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>{content.eyebrow}</span>
              </span>
            </div>
          </div>

          {/* Editorial Bio + Quick-Facts Bento */}
          <div className="grid lg:grid-cols-12 gap-7 lg:gap-9 items-start">
            {/* Left Column: Lead Hook + Narrative + Highlights */}
            <div className="lg:col-span-7 space-y-5">
              <div
                className={`border-l-2 pl-4 sm:pl-5 py-0.5 ${
                  theme === "light" ? "border-blue-600/75" : "border-sky-400/75"
                }`}
              >
                <p className="text-base sm:text-lg font-bold tracking-tight leading-snug">
                  {aboutLead}
                </p>
              </div>

              <div className="space-y-4">
                {paragraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-sm sm:text-[15px] opacity-85 leading-[1.78]"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              {highlights.length > 0 && (
                <div className="pt-2 space-y-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] opacity-55">
                    Core &amp; Beyond the Keyboard
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {highlights.map((tag) => (
                      <span
                        key={tag}
                        className="liquid-pill px-3 py-1.5 rounded-full text-xs font-medium opacity-90"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Quick-Facts Bento Grid */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between px-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-400">
                  Quick-Facts Bento
                </p>
                <span className="text-[11px] font-medium opacity-60">
                  KIIT University &apos;29
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quickFacts.map((fact) => {
                  const cfg = FACT_ICON_CONFIG[fact.icon || "focus"] || FACT_ICON_CONFIG.focus;
                  const Icon = cfg.Icon;
                  const isAvailability = fact.icon === "availability";

                  return (
                    <div
                      key={fact.id}
                      className={`liquid-glass-droplet rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                        fact.spanFull ? "sm:col-span-2" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-60">
                          {fact.label}
                        </span>
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${cfg.badge}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-bold tracking-tight leading-snug flex items-center gap-2">
                          {isAvailability && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                          )}
                          <span>{fact.value}</span>
                        </p>
                        <p className="text-[11px] opacity-70 leading-relaxed mt-1">
                          {fact.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </LiquidCard>
      </RevealBlock>
    </section>
  );
}
