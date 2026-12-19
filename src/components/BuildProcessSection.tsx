"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Pencil, Plus } from "lucide-react";
import { BuildProcessStep } from "@/types/portfolio";
import { ProcessRail } from "./EngineeringFlow";
import { RevealBlock } from "./ScrollReveal";
import { usePortfolio } from "./PortfolioProvider";

export function BuildProcessSection() {
  const { content, auth, editMode, theme } = usePortfolio();
  const steps: BuildProcessStep[] = content.buildProcess || [];

  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  if (steps.length === 0) return null;

  const allExpanded = steps.every((s) => expandedIds.includes(s.id));

  const toggleStep = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    setExpandedIds(allExpanded ? [] : steps.map((s) => s.id));
  };

  return (
    <section id="process" className="pt-8 border-t border-current/15">
      <RevealBlock variant="clip-up">
        <div className="grid md:grid-cols-12 gap-6 md:gap-10 items-start">
          {/* Left Column: Editorial Heading */}
          <div className="md:col-span-5 space-y-2">
            <p className="text-[11px] tabular-nums uppercase tracking-[0.2em] text-blue-400">
              {content.sectionCopy?.buildProcessEyebrow || "Engineering Workflow"}
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              How I{" "}
              <span className="editorial-serif editorial-accent text-[1.16em] pr-1">
                work.
              </span>
            </h2>
            <button type="button" className="liquid-pill rounded-full px-4 py-2 text-xs font-semibold" onClick={toggleAll}>{allExpanded?"Collapse notes":"Expand notes"}</button>
            {auth.authenticated && editMode && (
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("ng:open-studio", { detail: { tab: "How I Build" } })
                  )
                }
                className="px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow transition mt-2"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit Workflow</span>
              </button>
            )}
          </div>

          {/* Right Column: Clean Minimalist Accordion */}
          <div className="md:col-span-7 divide-y divide-current/12 border-b border-current/12">
            {steps.map((item) => {
              const isOpen = expandedIds.includes(item.id);
              const panelId = `build-step-panel-${item.id}`;
              return (
                <div
                  key={item.id}
                  className={`transition-all duration-300 ${
                    isOpen ? "py-2" : ""
                  }`}
                >
                  <div
                    className={`rounded-2xl transition-all duration-300 ${
                      isOpen
                        ? "liquid-glass-droplet p-3.5 my-1 ring-1 ring-sky-400/35"
                        : "px-2 py-2.5 hover:bg-current/[0.03]"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleStep(item.id)}
                      className="w-full text-left flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                        <span
                          className="text-xs tabular-nums font-bold text-blue-500 shrink-0"
                        >
                          {item.step}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-bold tracking-tight group-hover:text-sky-400 transition-colors">
                            {item.title}
                          </h3>
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                          isOpen ? "text-blue-500 rotate-180" : "opacity-70 group-hover:opacity-100"
                        }`}
                      >
                        {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          key="content"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            height: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                            opacity: { duration: 0.22, ease: "easeOut" },
                          }}
                          className="overflow-hidden"
                        >
                          <div className="pt-3.5 sm:pl-[3.35rem] space-y-3">
                            <p className="text-xs sm:text-sm opacity-85 leading-relaxed max-w-3xl">
                              {item.description}
                            </p>

                            {item.tags && item.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {item.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] tabular-nums border ${
                                      theme === "light"
                                        ? "bg-blue-600/10 text-blue-700 border-blue-500/25"
                                        : "bg-sky-500/12 text-sky-300 border-sky-400/25"
                                    }`}
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </RevealBlock>
      <ProcessRail />
    </section>
  );
}
