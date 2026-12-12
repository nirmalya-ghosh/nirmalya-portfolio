"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Brain,
  Check,
  Code2,
  Copy,
  Cpu,
  FileText,
  FolderGit2,
  Layers,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { usePortfolio } from "@/components/PortfolioProvider";
import { LiquidCard } from "@/components/LiquidCard";
import { RevealBlock } from "@/components/ScrollReveal";
import { CodingStatsBoxes } from "@/components/CodingStatsBoxes";
import { ProjectEditorModal } from "@/components/ProjectEditorModal";
import { GithubIcon, LeetCodeIcon, LinkedinIcon } from "@/components/BrandIcons";
import { getSkillProficiency, SkillIconBadge } from "@/components/SkillIcons";
import { PortfolioShowcase } from "@/components/PortfolioShowcase";
import { caseHref, getCaseStudy } from "@/lib/showcase";
import { BuildProcessSection } from "@/components/BuildProcessSection";
import { ContactMessageForm } from "@/components/ContactMessageForm";
import { EditorialHeading } from "@/components/EditorialHeading";
import { LiveIstClock } from "@/components/LiveIstClock";
import { CertificationsSection } from "@/components/CertificationsSection";
import { InternshipsSection } from "@/components/InternshipsSection";
import { HeroPortraitShowcase } from "@/components/HeroPortraitShowcase";
import { ProjectItem } from "@/types/portfolio";

const SECTIONS = ["hero", "selected-work", "proof", "projects", "internships", "certifications", "process", "skills", "contact"] as const;
const SKILL_TABS = ["All", "AI & Data", "DSA & Core", "Full-Stack", "Security & DevOps"] as const;

const SANDBOX_SAMPLES = [
  {
    label: "Support Ticket",
    raw: "URGENT: Checkout API returning 502 for Mumbai users since 9:15 PM IST, order #88412",
    output: {
      intent: "incident_report",
      severity: "P1_HIGH",
      service: "checkout-api",
      region: "ap-south-1",
      confidence: 0.94,
    },
  },
  {
    label: "Recruiter Note",
    raw: "Looking for B.Tech CSE intern strong in Python, DP/Graphs, and Next.js for Summer 2026",
    output: {
      role: "SWE / AI-ML Intern",
      required_skills: ["Python", "DSA", "Next.js"],
      candidate_match: "96%",
      confidence: 0.92,
    },
  },
];

export default function HomePage() {
  const {
    content,
    projects,
    leetcode,
    notify,
    setResumeModalOpen,
    setAssistantOpen,
    setAuthModalOpen,
    auth,
    editMode,
    setProjects,
  } = usePortfolio();

  const [activeSection, setActiveSection] = useState(0);
  const [editingFeatured, setEditingFeatured] = useState<Partial<ProjectItem> | null>(null);
  const [isNewFeatured, setIsNewFeatured] = useState(false);
  const [skillTab, setSkillTab] = useState<(typeof SKILL_TABS)[number]>("All");
  const [sandboxIdx, setSandboxIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const renderSectionEdit = (tabName: string, label = "Edit") => {
    if (!auth.authenticated || !editMode) return null;
    return (
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(new CustomEvent("ng:open-studio", { detail: { tab: tabName } }))
        }
        className="px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow transition"
      >
        <Pencil className="w-3 h-3" />
        <span>{label}</span>
      </button>
    );
  };

  // Spatial Arrow-Key Section Navigation (↑ / ↓ or J / K when not typing in an input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.target as HTMLElement)?.getAttribute("aria-label")?.includes("3D")) return;

      if (e.key === "ArrowDown" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        const next = Math.min(SECTIONS.length - 1, activeSection + 1);
        setActiveSection(next);
        document.getElementById(SECTIONS[next])?.scrollIntoView({ behavior: "smooth" });
      } else if (e.key === "ArrowUp" || e.key.toLowerCase() === "k") {
        e.preventDefault();
        const prev = Math.max(0, activeSection - 1);
        setActiveSection(prev);
        document.getElementById(SECTIONS[prev])?.scrollIntoView({ behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSection]);

  const copyValue = (label: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(label);
    notify(`${label} copied!`, "success");
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const filteredSkills =
    skillTab === "All"
      ? content.skills
      : content.skills.filter((s) => s.category === skillTab);

  const featuredProjects = projects.filter((p) => p.featured).slice(0, 3);
  const lcPct = Math.round((leetcode.totalSolved / Math.max(1, leetcode.totalQuestions)) * 100);

  return (
    <div className="space-y-16 sm:space-y-20 lg:space-y-24 relative">
      {/* 1. HERO SECTION */}
      <section id="hero" className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 lg:gap-8 items-start pt-2 sm:pt-4">
        {/* Mobile First: Open for Internships Pill at Top-Left Corner, then Portrait & Centered Name */}
        <div className="min-w-0 md:hidden space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 liquid-glass-droplet px-3.5 py-1.5 rounded-full text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{content.availabilityText}</span>
            </div>
            <LiveIstClock compact />
            {renderSectionEdit("Hero & Bio", "Edit Hero & Bio")}
          </div>
          <HeroPortraitShowcase mobilePoster />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="min-w-0 md:col-span-7 space-y-6"
        >
          <div className="space-y-5">
            <div className="hidden md:flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 liquid-glass-droplet px-3.5 py-1.5 rounded-full text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{content.availabilityText}</span>
              </div>
              <LiveIstClock />
              {renderSectionEdit("Hero & Bio", "Edit Hero & Bio")}
            </div>

            <div className="space-y-3">
              <h1 className="sr-only md:not-sr-only text-5xl sm:text-[4.25rem] font-extrabold tracking-tight leading-[1.03]">
                {content.fullName}
              </h1>
              <p className="text-xl sm:text-2xl font-bold tracking-tight opacity-95">
                <EditorialHeading text={content.headline} />
              </p>

              <p className="text-sm sm:text-base opacity-75 max-w-xl leading-relaxed">
                {content.subheadline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="#try-structure-x"
                className="liquid-glass-blue glass-shimmer px-5 py-3 rounded-full text-sm font-semibold flex items-center gap-2"
              >
                <FolderGit2 className="w-4 h-4" />
                <span>Try Structure-X</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setResumeModalOpen(true)}
                className="liquid-pill glass-shimmer px-5 py-3 rounded-full text-sm font-semibold flex items-center gap-2 hover:bg-white/10 transition"
              >
                <FileText className="w-4 h-4 text-blue-400" />
                <span>Preview Resume</span>
              </button>
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className="liquid-pill px-4 py-3 rounded-full text-sm font-medium flex items-center gap-2 hover:bg-white/10 transition"
              >
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>Ask Nirmalya AI</span>
              </button>
            </div>
          </div>

          {/* ABOUT ME SECTION UNDER HERO INTRO */}
          <LiquidCard className="p-5 sm:p-6 space-y-3.5" cursorHint="About Me">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] tabular-nums uppercase tracking-widest text-blue-400 font-semibold">
                {content.sectionCopy?.aboutEyebrow || "ABOUT ME"}
              </span>
              <div className="flex items-center gap-1.5">
                {renderSectionEdit("About & Quick Facts", "Edit")}
                <span className="liquid-pill px-2.5 py-0.5 rounded-full text-[10px] tabular-nums text-emerald-400">
                  KIIT &apos;29
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-bold leading-snug">
                {content.aboutLead ||
                  "Curious by nature, driven by logic, and always exploring what's possible."}
              </p>
              {content.aboutParagraphs.map((para, idx) => (
                <p key={idx} className="text-xs opacity-80 leading-relaxed">
                  {para}
                </p>
              ))}
            </div>
          </LiquidCard>
        </motion.div>

        {/* Desktop View: Cutout Portrait Showcase on Right */}
        <div className="hidden md:flex md:col-span-5 justify-center md:sticky md:top-24">
          <HeroPortraitShowcase />
        </div>
      </section>

      <PortfolioShowcase />

      {/* QUICK FACTS STRIP */}
      {content.quickFacts && content.quickFacts.length > 0 && (
        <section aria-label="Quick Facts" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {content.quickFacts.slice(0, 4).map((fact) => (
            <div key={fact.id} className="liquid-glass-droplet rounded-2xl p-3.5 sm:p-4 min-w-0">
              <p className="text-[10px] uppercase tracking-wider opacity-60 font-semibold truncate">
                {fact.label}
              </p>
              <p className="text-xs sm:text-sm font-bold mt-0.5 break-words">{fact.value}</p>
              {fact.detail && (
                <p className="text-[11px] opacity-65 mt-0.5 leading-snug break-words">{fact.detail}</p>
              )}
            </div>
          ))}
        </section>
      )}

      {/* 2. LIVE CODING PROOF BENTO */}
      <section id="proof" className="space-y-6">
        <RevealBlock variant="clip-up">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400">
              {content.sectionCopy?.proofEyebrow || "LIVE PROGRESS TRACKER"}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              <EditorialHeading
                text={content.sectionCopy?.proofHeading || "Code, commits & consistency."}
              />
            </h2>
          </div>
        </div>
        </RevealBlock>

        <RevealBlock variant="blur-focus">
          <CodingStatsBoxes />
        </RevealBlock>
      </section>

      {/* 3. FEATURED PROJECTS */}
      <section id="projects" className="space-y-6">
        <RevealBlock variant="clip-up">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400">
              {content.sectionCopy?.featuredEyebrow || "Selected Work"}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              <EditorialHeading text={content.sectionCopy?.featuredHeading || "Featured"} />
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {auth.authenticated && editMode && (
              <button
                type="button"
                onClick={() => {
                  setIsNewFeatured(true);
                  setEditingFeatured({
                    title: "",
                    tagline: "",
                    description: "",
                    category: "AI/ML",
                    techStack: ["Python", "Next.js"],
                    githubUrl: content.contact.githubUrl,
                    featured: true,
                  });
                }}
                className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Featured</span>
              </button>
            )}
            <Link
              href="/projects"
              className="liquid-glass-blue glass-shimmer px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5"
            >
              <span>View All {projects.length} GitHub Projects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
        </RevealBlock>

        {/* Featured Projects Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredProjects.map((proj, idx) => (
            <RevealBlock key={proj.id} variant="spring-pop" delay={idx * 0.08}>
            <LiquidCard className="p-6 flex flex-col justify-between gap-4 h-full">
              <div className="space-y-3">
                {proj.bannerImage && (
                  <div className="rounded-2xl overflow-hidden aspect-[16/9] bg-black/25 border border-current/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proj.bannerImage}
                      alt={`${proj.title} banner`}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="liquid-pill px-2.5 py-0.5 rounded-full text-[10px] tabular-nums">
                    {proj.category}
                  </span>
                  <span className="text-[11px] tabular-nums opacity-60">{proj.source}</span>
                </div>
                <h3 className="text-lg font-bold">{proj.title}</h3>
                <p className="text-xs opacity-75 leading-relaxed line-clamp-3">{proj.tagline}</p>
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {proj.techStack.slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="liquid-pill px-2 py-0.5 rounded-full text-[10px] tabular-nums"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-3">
                    <a
                      href={proj.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium flex items-center gap-1 hover:text-blue-400 transition"
                    >
                      <GithubIcon className="w-3.5 h-3.5" />
                      <span>Repo</span>
                    </a>
                    <Link
                      href={caseHref(getCaseStudy(proj.slug)?.slug ?? "")}
                      className="text-xs font-medium text-blue-400 flex items-center gap-1 hover:underline"
                    >
                      <span>{getCaseStudy(proj.slug) ? "Case Study" : "All Projects"}</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>

                  {auth.authenticated && editMode && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewFeatured(false);
                          setEditingFeatured(proj);
                        }}
                        className="p-1.5 rounded-full bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                        title="Edit Featured Project"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(
                            `/api/projects?id=${encodeURIComponent(proj.id)}`,
                            { method: "DELETE" }
                          );
                          const data = await res.json();
                          if (res.ok && Array.isArray(data.projects)) {
                            setProjects(data.projects);
                            notify("Project removed / hidden", "info");
                          }
                        }}
                        className="p-1.5 rounded-full bg-rose-500/20 text-rose-400 hover:bg-rose-500/30"
                        title="Delete / Hide Project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </LiquidCard>
            </RevealBlock>
          ))}
        </div>

        <ProjectEditorModal
          project={editingFeatured}
          isNew={isNewFeatured}
          onClose={() => setEditingFeatured(null)}
          onChange={setEditingFeatured}
        />
      </section>

      {/* 3.4 MY INTERNSHIPS */}
      <InternshipsSection />

      {/* 3.5 CERTIFICATIONS SHOWCASE MARQUEE */}
      <CertificationsSection />

      {/* 4. REDESIGNED SKILLS, EDUCATION & WORKFLOW */}
      <section id="skills" className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <RevealBlock variant="slide-left" className="min-w-0 md:col-span-7">
        <LiquidCard className="p-5 sm:p-6 space-y-4 h-full" tilt={false}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400 flex items-center gap-2">
                <span>{content.sectionCopy?.skillsEyebrow || "TECH STACK & CAPABILITIES"}</span>
                {renderSectionEdit("Skills", "Edit Toolkit")}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                <EditorialHeading
                  text={content.sectionCopy?.skillsHeading || "My Toolkit"}
                />
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SKILL_TABS.map((tab) => {
                const active = skillTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSkillTab(tab)}
                    className={`relative px-3 py-1 rounded-full text-[11px] font-medium transition ${
                      active ? "text-[var(--fg-primary)] font-semibold" : "liquid-pill hover:bg-white/10"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="skill-tab-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 28 }}
                        className="absolute inset-0 rounded-full liquid-active-droplet z-0"
                      />
                    )}
                    <span className="relative z-10">{tab}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {skillTab === "All" ? (
            /* Compact 2x2 Categorized Toolkit View */
            <div className="grid sm:grid-cols-2 gap-3.5">
              {(
                [
                  { name: "AI & Data", icon: Brain, color: "text-blue-400", bg: "bg-blue-500/15", pctText: "text-sky-400" },
                  { name: "DSA & Core", icon: Cpu, color: "text-amber-400", bg: "bg-amber-500/15", pctText: "text-amber-400" },
                  { name: "Full-Stack", icon: Layers, color: "text-emerald-400", bg: "bg-emerald-500/15", pctText: "text-emerald-400" },
                  { name: "Security & DevOps", icon: ShieldCheck, color: "text-violet-400", bg: "bg-violet-500/15", pctText: "text-violet-400" },
                ] as const
              ).map((dom) => {
                const Icon = dom.icon;
                const domainSkills = content.skills.filter((s) => s.category === dom.name);
                const avgPct =
                  domainSkills.length > 0
                    ? Math.round(
                        domainSkills.reduce((acc, s) => acc + getSkillProficiency(s), 0) /
                          domainSkills.length
                      )
                    : 0;
                return (
                  <div
                    key={dom.name}
                    className="liquid-glass-droplet rounded-2xl p-3.5 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-current/10">
                      <button
                        type="button"
                        onClick={() => setSkillTab(dom.name)}
                        className="flex items-center gap-2 text-left group"
                      >
                        <span className={`p-1.5 rounded-xl ${dom.bg} ${dom.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-xs font-bold group-hover:text-blue-400 transition">
                          {dom.name}
                        </span>
                      </button>
                      <span className="text-[10px] font-semibold tabular-nums opacity-70">
                        {domainSkills.length} · {avgPct}% avg
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {domainSkills.map((skill) => {
                        const pct = getSkillProficiency(skill);
                        return (
                          <div
                            key={skill.id}
                            className="liquid-pill rounded-xl px-2.5 py-1.5 inline-flex items-center gap-2 max-w-full"
                            title={`${skill.name} · ${skill.level} (${pct}%)`}
                          >
                            <SkillIconBadge skill={skill} size="sm" />
                            <span className="text-[11px] font-semibold truncate">{skill.name}</span>
                            <span className={`text-[10px] font-bold tabular-nums ${dom.pctText}`}>
                              {pct}%
                            </span>
                            {auth.authenticated && editMode && (
                              <button
                                type="button"
                                onClick={() =>
                                  window.dispatchEvent(
                                    new CustomEvent("ng:open-studio", { detail: { tab: "Skills" } })
                                  )
                                }
                                title={`Edit ${skill.name}`}
                                className="p-0.5 rounded-full bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/35 transition"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Filtered Category Detailed Mastery View */
            <div className="grid sm:grid-cols-2 gap-3">
              {filteredSkills.map((skill) => {
                const pct = getSkillProficiency(skill);
                const accentGradient =
                  skill.category === "AI & Data"
                    ? "from-blue-500 via-sky-400 to-cyan-300"
                    : skill.category === "DSA & Core"
                      ? "from-amber-500 via-orange-400 to-yellow-300"
                      : skill.category === "Full-Stack"
                        ? "from-emerald-500 via-teal-400 to-green-300"
                        : "from-violet-500 via-purple-400 to-fuchsia-300";
                const pctColor =
                  skill.category === "AI & Data"
                    ? "text-sky-400"
                    : skill.category === "DSA & Core"
                      ? "text-amber-400"
                      : skill.category === "Full-Stack"
                        ? "text-emerald-400"
                        : "text-violet-400";
                return (
                  <motion.div
                    layout
                    key={skill.id}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="group liquid-glass-droplet rounded-2xl p-3 transition space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SkillIconBadge skill={skill} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{skill.name}</p>
                          <p className="text-[10px] tabular-nums opacity-65 truncate">{skill.level}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-xs font-extrabold tabular-nums ${pctColor}`}>
                          {pct}%
                        </span>
                        {auth.authenticated && editMode && (
                          <button
                            type="button"
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent("ng:open-studio", { detail: { tab: "Skills" } })
                              )
                            }
                            title={`Edit ${skill.name}`}
                            className="p-1 rounded-full bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/35 transition"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-current/10 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${pct}%` }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className={`h-full rounded-full bg-gradient-to-r ${accentGradient}`}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </LiquidCard>
        </RevealBlock>

        <RevealBlock variant="slide-right" delay={0.08} className="md:col-span-5">
        <LiquidCard className="p-6 sm:p-8 space-y-5 h-full">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400">
                {content.sectionCopy?.educationEyebrow || "Academic Path"}
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight mt-0.5">
                <EditorialHeading
                  text={content.sectionCopy?.educationHeading || "Education & Direction"}
                />
              </h2>
            </div>
            {renderSectionEdit("Education", "Edit")}
          </div>

          <div className="space-y-4 border-l-2 border-blue-500/40 pl-4">
            {content.education.map((edu) => (
              <div key={edu.id} className="space-y-1">
                <span className="text-[11px] tabular-nums text-blue-400">{edu.period}</span>
                <h3 className="text-sm font-bold">{edu.institution}</h3>
                <p className="text-xs font-medium opacity-85">{edu.degree}</p>
                {edu.details.map((d, i) => (
                  <p key={i} className="text-[11px] opacity-65">
                    {d}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-current/10">
            {content.directionPillars.map((pillar) => (
              <div key={pillar.id} className="liquid-glass-droplet rounded-2xl p-3">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-blue-400" />
                  {pillar.title}
                </p>
                <p className="text-[11px] opacity-70 mt-0.5">{pillar.description}</p>
              </div>
            ))}
          </div>
        </LiquidCard>
        </RevealBlock>
      </section>

      {/* 5.5 HOW I BUILD — CLEAN EDITORIAL 2-COLUMN WORKFLOW */}
      <BuildProcessSection />

      {/* 6. CONTACT & FOOTER */}
      <section id="contact" className="space-y-6">
        <div className="grid md:grid-cols-12 gap-6">
          <RevealBlock variant="spring-pop" className="md:col-span-5">
          <LiquidCard className="p-6 sm:p-8 space-y-5 h-full">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400">
                  {content.sectionCopy?.contactEyebrow || "Open for Work"}
                </p>
                {renderSectionEdit("Contact & Links", "Edit Contact")}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                <EditorialHeading text={content.sectionCopy?.contactHeading || "Get In Touch"} />
              </h2>
              <p className="text-xs opacity-75 mt-2 leading-relaxed">
                {content.sectionCopy?.contactDescription ||
                  "Ready for internships and collaborations in AI/ML, full-stack software engineering, and security-aware systems."}
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => copyValue("Email", content.contact.email)}
                className="liquid-glass-droplet w-full rounded-2xl px-4 py-3 flex items-center justify-between text-xs hover:bg-white/25 transition"
              >
                <span className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-blue-400" />
                  <span>{content.contact.email}</span>
                </span>
                {copiedKey === "Email" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 opacity-60" />
                )}
              </button>

              <button
                type="button"
                onClick={() => copyValue("Phone", content.contact.phone)}
                className="liquid-glass-droplet w-full rounded-2xl px-4 py-3 flex items-center justify-between text-xs hover:bg-white/25 transition"
              >
                <span className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-400" />
                  <span>{content.contact.phone}</span>
                </span>
                {copiedKey === "Phone" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 opacity-60" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={content.contact.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="liquid-pill px-3.5 py-2 rounded-full text-xs font-medium flex items-center gap-1.5 hover:bg-white/10"
              >
                <LinkedinIcon className="w-3.5 h-3.5 text-blue-400" />
                LinkedIn
              </a>
              <a
                href={content.contact.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="liquid-pill px-3.5 py-2 rounded-full text-xs font-medium flex items-center gap-1.5 hover:bg-white/10"
              >
                <GithubIcon className="w-3.5 h-3.5" />
                GitHub
              </a>
              <a
                href={content.contact.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="liquid-pill px-3.5 py-2 rounded-full text-xs font-medium flex items-center gap-1.5 hover:bg-white/10"
              >
                WhatsApp
              </a>
            </div>
          </LiquidCard>
          </RevealBlock>

          <RevealBlock variant="blur-focus" delay={0.08} className="md:col-span-7">
          <LiquidCard className="p-6 sm:p-8 h-full">
            <ContactMessageForm />
          </LiquidCard>
          </RevealBlock>
        </div>

        {/* Footer */}
        <footer className="liquid-glass rounded-3xl px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs opacity-80">
          <span>
            {content.sectionCopy?.footerText || `Designed & Built by ${content.fullName} © 2026`}
          </span>
          <div className="flex items-center gap-3 tabular-nums text-[11px]">
            {renderSectionEdit("Headings & Footer", "Edit Footer")}
            <span className="hidden sm:inline">↑↓ Sections · ⌘K Palette · Ctrl+` Terminal</span>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("ng:open-cookie-consent"))}
              className="liquid-pill px-3 py-1 rounded-full hover:bg-white/10"
            >
              Cookies
            </button>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="liquid-pill px-3 py-1 rounded-full flex items-center gap-1.5 hover:bg-white/10"
            >
              <Lock className="w-3 h-3" />
              <span>{auth.authenticated ? "Owner Studio" : "Developer Login"}</span>
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
