"use client";

import Image from "next/image";
import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
} from "lucide-react";
import { LiquidCard } from "./LiquidCard";
import { RevealBlock } from "./ScrollReveal";

interface InternshipCertificate {
  src: string;
  label: string;
}

interface InternshipEntry {
  id: string;
  period: string;
  role: string;
  organization: string;
  summary: string;
  bullets: string[];
  linkLabel: string;
  postUrl?: string;
  certificates: InternshipCertificate[];
}

const INTERNSHIPS: InternshipEntry[] = [
  {
    id: "oasis-infobyte-2026",
    period: "DEC 2025 – JAN 2026 · AICTE OIB-SIP · STAR PERFORMER",
    role: "Web Development & Designing Intern",
    organization: "Oasis Infobyte · Credential ID: OIB/D1/IP111",
    summary:
      "I built responsive pages during a one-month web development internship and earned Star Performer recognition on 15 January 2026.",
    bullets: [
      "Built mobile layouts with semantic HTML, CSS and JavaScript.",
      "Handled form validation and page updates in the browser.",
    ],
    linkLabel: "View certificates",
    postUrl: "https://lnkd.in/p/dMmuVKPq",
    certificates: [
      {
        src: "/internships/oasis-completion.jpg",
        label: "Oasis Infobyte — Certificate of Completion",
      },
      {
        src: "/internships/oasis-star-performer.jpg",
        label: "Oasis Infobyte — Star Performer Appreciation",
      },
    ],
  },
  {
    id: "hackerrank-swe-intern-2026",
    period: "JUN 2026 · ROLE CERTIFICATION · ID: 04264B231797",
    role: "HackerRank role assessment",
    organization: "Software Engineer Intern certification",
    summary:
      "I completed a timed assessment in programming, SQL and problem solving.",
    bullets: [
      "Solved timed DSA and coding challenges requiring optimal time/space complexity, edge-case coverage, and clean modular implementation.",
      "Earned 5 June 2026 · Credential 04264B231797",
    ],
    linkLabel: "View certificate",
    certificates: [
      {
        src: "/internships/hackerrank-swe-intern.jpg",
        label: "HackerRank — Software Engineer Intern Certificate",
      },
    ],
  },
];

export function InternshipsSection() {
  const [activeGroup, setActiveGroup] = useState<{
    certs: InternshipCertificate[];
    index: number;
  } | null>(null);

  useEffect(() => {
    if (!activeGroup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveGroup(null);
      } else if (e.key === "ArrowRight" && activeGroup.certs.length > 1) {
        setActiveGroup((g) =>
          g ? { ...g, index: (g.index + 1) % g.certs.length } : null
        );
      } else if (e.key === "ArrowLeft" && activeGroup.certs.length > 1) {
        setActiveGroup((g) =>
          g
            ? { ...g, index: (g.index - 1 + g.certs.length) % g.certs.length }
            : null
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeGroup]);

  return (
    <section id="internships" className="space-y-6">
      <RevealBlock variant="clip-up">
        <div>
          <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400">
            EXPERIENCE &amp; ROLE CREDENTIALS
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
            Professional{" "}
            <span className="editorial-serif editorial-accent text-[1.16em] pr-1">
              experience.
            </span>
          </h2>
        </div>
      </RevealBlock>

      <div className="space-y-5">
        {INTERNSHIPS.map((item, idx) => (
          <RevealBlock key={item.id} variant="blur-focus" delay={idx * 0.08}>
            <LiquidCard className="p-5 sm:p-7" tilt={false}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Left Column: Role, Impact Bullets & Action Links */}
                <div className="lg:col-span-7 space-y-3.5 min-w-0">
                  <div className="space-y-1">
                    {idx===0?<span aria-hidden className="mb-3 inline-grid size-10 place-items-center rounded-xl bg-blue-800 text-white font-bold">OI</span>:<Image alt="HackerRank" src="/issuers/hackerrank.svg" width={40} height={40} className="mb-3 bg-white p-2 rounded-xl"/>}
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-500 tabular-nums">
                      {item.period}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                      {item.role}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold opacity-80">
                      {item.organization}
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm opacity-85 leading-relaxed">
                    {item.summary}
                  </p>

                  <ul className="space-y-1.5 text-xs sm:text-[13px] opacity-80 leading-relaxed">
                    {item.bullets.map((b, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveGroup({ certs: item.certificates, index: 0 })
                      }
                      className="text-xs sm:text-sm font-semibold text-blue-500 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{item.linkLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    {item.postUrl && (
                      <a
                        href={item.postUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium opacity-75 hover:opacity-100 hover:text-blue-500 inline-flex items-center gap-1 transition"
                      >
                        <span>LinkedIn Post</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Right Column: Framed Certificate(s) Preview */}
                <div className="lg:col-span-5">
                  {item.certificates.length > 1 ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      {item.certificates.map((cert, cIdx) => (
                        <button
                          key={cert.src}
                          type="button"
                          onClick={() =>
                            setActiveGroup({
                              certs: item.certificates,
                              index: cIdx,
                            })
                          }
                          className="group/cert p-[1.5px] rounded-2xl cert-moving-border shadow-md transition-transform duration-300 hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-blue-400/60"
                          title={cert.label}
                        >
                          <div className="rounded-[14.5px] overflow-hidden bg-white/90 dark:bg-slate-950/75">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={cert.src}
                              alt={cert.label}
                              className="w-full h-auto object-contain block transition-transform duration-300 group-hover/cert:scale-[1.02]"
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveGroup({ certs: item.certificates, index: 0 })
                      }
                      className="group/cert block w-full max-w-[360px] mx-auto p-[1.5px] rounded-2xl cert-moving-border shadow-md transition-transform duration-300 hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-blue-400/60"
                      title={item.certificates[0].label}
                    >
                      <div className="rounded-[14.5px] overflow-hidden bg-white/90 dark:bg-slate-950/75">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.certificates[0].src}
                          alt={item.certificates[0].label}
                          className="w-full h-auto object-contain block transition-transform duration-300 group-hover/cert:scale-[1.02]"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </LiquidCard>
          </RevealBlock>
        ))}
      </div>

      {/* Full-Size Internship Certificate Lightbox */}
      <AnimatePresence>
        {activeGroup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveGroup(null)}
            className="fixed inset-0 z-[96] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-strong rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col"
            >
              <div className="px-4 sm:px-5 py-3 border-b border-current/10 flex items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-bold truncate">
                  {activeGroup.certs[activeGroup.index]?.label}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeGroup.certs.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveGroup((g) =>
                            g
                              ? {
                                  ...g,
                                  index:
                                    (g.index - 1 + g.certs.length) %
                                    g.certs.length,
                                }
                              : null
                          )
                        }
                        className="liquid-pill p-1.5 rounded-full hover:bg-white/10"
                        aria-label="Previous certificate"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveGroup((g) =>
                            g
                              ? { ...g, index: (g.index + 1) % g.certs.length }
                              : null
                          )
                        }
                        className="liquid-pill p-1.5 rounded-full hover:bg-white/10"
                        aria-label="Next certificate"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveGroup(null)}
                    className="liquid-pill p-1.5 rounded-full hover:bg-white/10"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3 sm:p-5 overflow-y-auto flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeGroup.certs[activeGroup.index]?.src}
                  alt={activeGroup.certs[activeGroup.index]?.label}
                  className="max-w-full max-h-[78vh] w-auto h-auto object-contain rounded-xl"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
