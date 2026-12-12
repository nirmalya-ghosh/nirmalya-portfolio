"use client";

import Link from "next/link";
import { SelectedWork } from "@/components/PortfolioShowcase";
import { caseHref, getCaseStudy } from "@/lib/showcase";
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderGit2,
  GitFork,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { usePortfolio } from "@/components/PortfolioProvider";
import { LiquidCard } from "@/components/LiquidCard";
import { ProjectEditorModal } from "@/components/ProjectEditorModal";
import { EditorialHeading } from "@/components/EditorialHeading";
import { GithubIcon } from "@/components/BrandIcons";
import { ProjectItem } from "@/types/portfolio";

const CATEGORIES = ["All", "AI/ML", "Full-Stack", "Systems & DSA", "Security", "Other"] as const;

export default function ProjectsPage() {
  const { projects, setProjects, auth, editMode, refreshAll, notify } = usePortfolio();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [editingProject, setEditingProject] = useState<Partial<ProjectItem> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const selectedCase = selectedProject ? getCaseStudy(selectedProject.slug) : undefined;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, category, query]);

  // Arrow key navigation when a case study modal is open
  useEffect(() => {
    if (!selectedProject || filtered.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = filtered.findIndex((p) => p.id === selectedProject.id);
      if (idx === -1) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setSelectedProject(filtered[(idx + 1) % filtered.length]);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelectedProject(filtered[(idx - 1 + filtered.length) % filtered.length]);
      } else if (e.key === "Escape") {
        setSelectedProject(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedProject, filtered]);

  const handleSyncGithub = async () => {
    setSyncing(true);
    await refreshAll();
    setSyncing(false);
    notify("Synced all repositories from GitHub!", "success");
  };

  const handleDeleteProject = async (id: string) => {
    const res = await fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      if (Array.isArray(data.projects)) setProjects(data.projects);
      notify("Project removed / hidden", "info");
    } else {
      notify(data.error || "Unauthorized", "error");
    }
  };

  const openNewProject = () => {
    setIsNew(true);
    setEditingProject({
      title: "",
      tagline: "",
      description: "",
      architecture: "",
      category: "AI/ML",
      techStack: ["Python", "Next.js"],
      githubUrl: "https://github.com/nirmalya-ghosh",
      liveUrl: "",
      featured: true,
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400">
            GitHub Repository Archive + Case Studies
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-1">
            <EditorialHeading text="All Projects" trailing={` (${filtered.length})`} />
          </h1>
          <p className="text-sm opacity-75 mt-2 max-w-2xl">
            Every repository synced directly from GitHub alongside flagship case studies. Click any
            card for a Liquid Glass breakdown, and use <kbd className="tabular-nums">←</kbd>{" "}
            <kbd className="tabular-nums">→</kbd> to cycle.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSyncGithub}
            className="liquid-pill px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 hover:bg-white/10 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>Sync GitHub</span>
          </button>

          {auth.authenticated && editMode && (
            <button
              type="button"
              onClick={openNewProject}
              className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Project</span>
            </button>
          )}
        </div>
      </div>

      <section aria-labelledby="project-case-studies" className="space-y-3">
        <h2 id="project-case-studies" className="text-2xl font-bold">Flagship case studies</h2>
        <SelectedWork slugs={["structure-x", "vitalis", "pransetu", "aadhaarinsight-pro"]} />
      </section>

      {/* Filters & Search */}
      <div className="liquid-glass rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                category === cat ? "bg-blue-600 text-white" : "liquid-pill hover:bg-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 opacity-60 absolute left-3.5 top-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by repo or tech..."
            className="w-full pl-9 pr-3.5 py-2 rounded-full liquid-pill text-xs outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((proj) => (
          <LiquidCard
            key={proj.id}
            cursorHint="Open Case Study"
            onClick={() => setSelectedProject(proj)}
            className={`p-6 flex flex-col justify-between gap-4 cursor-pointer ${
              proj.hidden ? "opacity-50 border-dashed" : ""
            }`}
          >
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
              <div className="flex items-center justify-between gap-2">
                <span className="liquid-pill px-2.5 py-0.5 rounded-full text-[10px] tabular-nums">
                  {proj.category}
                </span>
                <div className="flex items-center gap-2 text-[11px] tabular-nums opacity-70">
                  {typeof proj.stars === "number" && (
                    <span className="flex items-center gap-0.5">
                      <Star className="w-3 h-3 text-amber-400" /> {proj.stars}
                    </span>
                  )}
                  {typeof proj.forks === "number" && (
                    <span className="flex items-center gap-0.5">
                      <GitFork className="w-3 h-3" /> {proj.forks}
                    </span>
                  )}
                </div>
              </div>

              <h2 className="text-lg font-bold flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-blue-400 shrink-0" />
                <span className="truncate">{proj.title}</span>
              </h2>
              <p className="text-xs opacity-75 leading-relaxed line-clamp-3">{proj.tagline}</p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {proj.techStack.slice(0, 4).map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded-full text-[10px] tabular-nums bg-current/5 border border-current/10"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div
                className="flex items-center justify-between pt-1"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-3">
                  <a
                    href={proj.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium flex items-center gap-1 hover:text-blue-400"
                  >
                    <GithubIcon className="w-3.5 h-3.5" />
                    GitHub
                  </a>
                  {proj.liveUrl && (
                    <a
                      href={proj.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-emerald-400 flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Live
                    </a>
                  )}
                </div>

                {auth.authenticated && editMode && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setEditingProject(proj);
                      }}
                      className="p-1.5 rounded-full bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                      title="Edit Project"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(proj.id)}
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
        ))}
      </div>

      {/* Case Study Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-[92] bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedProject.title}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-strong rounded-3xl w-full max-w-2xl p-6 sm:p-8 space-y-5 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="liquid-pill px-3 py-1 rounded-full text-[11px] tabular-nums">
                    {selectedProject.category} · {selectedProject.source}
                  </span>
                  <h2 className="text-2xl font-extrabold mt-2">{selectedProject.title}</h2>
                  <p className="text-sm opacity-80 mt-1">{selectedProject.tagline}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-full hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm leading-relaxed opacity-85">{selectedProject.description}</p>
              {selectedCase && <Link href={caseHref(selectedCase.slug)} className="inline-block text-sm font-bold underline underline-offset-4">Open full case study</Link>}


              {selectedProject.bannerImage && (
                <div className="rounded-2xl overflow-hidden aspect-[16/9] bg-black/30 border border-current/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedProject.bannerImage}
                    alt={`${selectedProject.title} banner`}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {selectedProject.architecture && (
                <div className="liquid-glass rounded-2xl p-4">
                  <p className="text-[11px] tabular-nums uppercase text-blue-400 mb-1">
                    System Architecture
                  </p>
                  <p className="text-xs tabular-nums">{selectedProject.architecture}</p>
                </div>
              )}

              {selectedProject.metrics && selectedProject.metrics.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  {selectedProject.metrics.map((m) => (
                    <div key={m.label} className="liquid-glass rounded-2xl p-3 text-center">
                      <p className="text-lg font-bold tabular-nums text-emerald-400">{m.value}</p>
                      <p className="text-[10px] opacity-70">{m.label}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {selectedProject.techStack.map((t) => (
                  <span key={t} className="liquid-pill px-3 py-1 rounded-full text-xs tabular-nums">
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-current/10">
                <div className="flex gap-2">
                  <a
                    href={selectedProject.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <GithubIcon className="w-3.5 h-3.5" />
                    View Repository
                  </a>
                  {selectedProject.liveUrl && (
                    <a
                      href={selectedProject.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="liquid-pill px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Live Demo
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const idx = filtered.findIndex((p) => p.id === selectedProject.id);
                      setSelectedProject(
                        filtered[(idx - 1 + filtered.length) % filtered.length]
                      );
                    }}
                    className="p-2 rounded-full liquid-pill hover:bg-white/10"
                    title="Previous (Left Arrow)"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = filtered.findIndex((p) => p.id === selectedProject.id);
                      setSelectedProject(filtered[(idx + 1) % filtered.length]);
                    }}
                    className="p-2 rounded-full liquid-pill hover:bg-white/10"
                    title="Next (Right Arrow)"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Owner-Only Add/Edit Project Modal with Banner Upload */}
      <ProjectEditorModal
        project={editingProject}
        isNew={isNew}
        onClose={() => setEditingProject(null)}
        onChange={setEditingProject}
      />
    </div>
  );
}
