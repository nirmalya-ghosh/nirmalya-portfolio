"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, Trash2, X } from "lucide-react";
import { ProjectItem } from "@/types/portfolio";
import { usePortfolio } from "./PortfolioProvider";

const CATEGORIES = ["AI/ML", "Full-Stack", "Systems & DSA", "Security", "Other"] as const;

interface ProjectEditorModalProps {
  project: Partial<ProjectItem> | null;
  isNew: boolean;
  onClose: () => void;
  onChange: React.Dispatch<React.SetStateAction<Partial<ProjectItem> | null>>;
  onSaved?: () => void;
}

export function ProjectEditorModal({
  project,
  isNew,
  onClose,
  onChange,
  onSaved,
}: ProjectEditorModalProps) {
  const { refreshAll, notify } = usePortfolio();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.8 * 1024 * 1024) {
      notify("Please choose an image under 1.8 MB (or paste an image URL).", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange((p) => (p ? { ...p, bannerImage: reader.result as string } : p));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;

    const method = isNew ? "POST" : "PATCH";
    const res = await fetch("/api/projects", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(project),
    });
    const data = await res.json();
    if (res.ok) {
      await refreshAll();
      onClose();
      onSaved?.();
      notify(isNew ? "Project added!" : "Project updated!", "success");
    } else {
      notify(data.error || "Unauthorized or failed to save project", "error");
    }
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[97] bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.form
            role="dialog"
            aria-modal="true"
            aria-label={isNew ? "Add New Project" : `Edit ${project.title || "Project"}`}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="liquid-glass-strong rounded-3xl w-full max-w-xl p-6 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {isNew ? "Add New Project" : `Edit "${project.title}"`}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-current/10"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Banner / Thumbnail Image Upload & URL */}
            <div className="rounded-2xl bg-current/5 border border-current/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-blue-400" />
                  Banner / Thumbnail Image
                </span>
                {project.bannerImage && (
                  <button
                    type="button"
                    onClick={() => onChange((p) => (p ? { ...p, bannerImage: "" } : p))}
                    className="text-[11px] text-rose-400 flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                )}
              </div>

              {project.bannerImage && (
                <div className="rounded-xl overflow-hidden aspect-[16/9] bg-black/30 border border-current/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={project.bannerImage}
                    alt={project.title || "Project banner preview"}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2 items-center">
                <input
                  value={project.bannerImage || ""}
                  onChange={(e) =>
                    onChange((p) => (p ? { ...p, bannerImage: e.target.value } : p))
                  }
                  placeholder="Paste image URL (https://...) or upload below"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                />
                <label className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition">
                  Upload File
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                required
                value={project.title || ""}
                onChange={(e) => onChange((p) => (p ? { ...p, title: e.target.value } : p))}
                placeholder="Project Title"
                className="px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
              />
              <select
                value={project.category || "AI/ML"}
                onChange={(e) =>
                  onChange((p) =>
                    p ? { ...p, category: e.target.value as ProjectItem["category"] } : p
                  )
                }
                className="px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="text-black">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <input
              value={project.tagline || ""}
              onChange={(e) => onChange((p) => (p ? { ...p, tagline: e.target.value } : p))}
              placeholder="One-line tagline"
              className="w-full px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
            />

            <textarea
              rows={3}
              value={project.description || ""}
              onChange={(e) => onChange((p) => (p ? { ...p, description: e.target.value } : p))}
              placeholder="Full engineering description"
              className="w-full px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
            />

            <input
              value={project.architecture || ""}
              onChange={(e) => onChange((p) => (p ? { ...p, architecture: e.target.value } : p))}
              placeholder="Architecture flow (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
            />

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={project.githubUrl || ""}
                onChange={(e) => onChange((p) => (p ? { ...p, githubUrl: e.target.value } : p))}
                placeholder="GitHub Repo URL"
                className="px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
              />
              <input
                value={project.liveUrl || ""}
                onChange={(e) => onChange((p) => (p ? { ...p, liveUrl: e.target.value } : p))}
                placeholder="Live Demo URL (optional)"
                className="px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
              />
            </div>

            <input
              value={(project.techStack || []).join(", ")}
              onChange={(e) =>
                onChange((p) =>
                  p
                    ? {
                        ...p,
                        techStack: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }
                    : p
                )
              }
              placeholder="Tech stack (comma-separated)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
            />

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(project.featured)}
                  onChange={(e) =>
                    onChange((p) => (p ? { ...p, featured: e.target.checked } : p))
                  }
                />
                <span>Show in Featured Section</span>
              </label>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(project.hidden)}
                  onChange={(e) =>
                    onChange((p) => (p ? { ...p, hidden: e.target.checked } : p))
                  }
                />
                <span>Hide from Public Visitors</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-current/10 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                Save Project
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
