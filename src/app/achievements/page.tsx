"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { usePortfolio } from "@/components/PortfolioProvider";
import { LiquidCard } from "@/components/LiquidCard";
import { EditorialHeading } from "@/components/EditorialHeading";
import { LeetCodeIcon, LinkedinIcon } from "@/components/BrandIcons";
import { CertificationAchievement } from "@/types/portfolio";
import { resolveCertificateImageUrl, resolveDrivePdfLinks } from "@/lib/drive-links";

const TYPES = ["All", "Certification", "Achievement", "Contest", "Hackathon"] as const;

export default function AchievementsPage() {
  const { certifications, setCertifications, auth, editMode, notify } = usePortfolio();
  const [filter, setFilter] = useState<(typeof TYPES)[number]>("All");
  const [editing, setEditing] = useState<Partial<CertificationAchievement> | null>(null);
  const [isNew, setIsNew] = useState(false);

  const filtered = useMemo(() => {
    if (filter === "All") return certifications;
    return certifications.filter((c) => c.type === filter);
  }, [certifications, filter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const method = isNew ? "POST" : "PATCH";
    const res = await fetch("/api/certifications", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = await res.json();
    if (res.ok) {
      if (Array.isArray(data.certifications)) setCertifications(data.certifications);
      setEditing(null);
      notify(isNew ? "Certification / Achievement added!" : "Updated!", "success");
    } else {
      notify(data.error || "Unauthorized", "error");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/certifications?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) {
      if (Array.isArray(data.certifications)) setCertifications(data.certifications);
      notify("Removed item", "info");
    } else {
      notify(data.error || "Unauthorized", "error");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400">
            LinkedIn Activity & Verified Milestones
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-1">
            <EditorialHeading text="Certifications & Achievements" />
          </h1>
          <p className="text-sm opacity-75 mt-2 max-w-2xl">
            Curated record of certifications, LinkedIn activity post highlights, competitive
            programming ranks, and hackathons.
          </p>
        </div>

        <div className="flex gap-2">
          <a
            href="https://www.linkedin.com/in/nirmalya-ghosh-422569377/recent-activity/all/"
            target="_blank"
            rel="noreferrer"
            className="liquid-pill px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 hover:bg-white/10"
          >
            <LinkedinIcon className="w-3.5 h-3.5 text-blue-400" />
            LinkedIn Activity
          </a>
          {auth.authenticated && editMode && (
            <button
              type="button"
              onClick={() => {
                setIsNew(true);
                setEditing({
                  title: "",
                  issuer: "",
                  date: "2026",
                  type: "Certification",
                  summary: "",
                  imageUrl: "",
                  pdfUrl: "",
                  linkedinPostUrl:
                    "https://www.linkedin.com/in/nirmalya-ghosh-422569377/recent-activity/all/",
                  credentialUrl: "",
                  skills: [],
                  featured: true,
                });
              }}
              className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Certificate / Achievement
            </button>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
              filter === t ? "bg-blue-600 text-white" : "liquid-pill hover:bg-white/10"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Adaptive Grid: 1-col Mobile, 2-col Tablet, 3-col Desktop (3x2 / 3x3) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => {
          const previewImg = resolveCertificateImageUrl(item.imageUrl, item.pdfUrl);
          const driveLinks = resolveDrivePdfLinks(item.pdfUrl, item.credentialUrl);
          const primaryViewUrl = driveLinks.viewUrl || item.credentialUrl || item.linkedinPostUrl;
          return (
          <LiquidCard key={item.id} className="p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="rounded-2xl overflow-hidden aspect-[16/10] border border-current/15 bg-gradient-to-br from-blue-500/10 via-sky-400/10 to-indigo-500/12">
                {previewImg ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewImg}
                    alt={`${item.title} certificate`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-full w-full p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="liquid-pill px-2.5 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1">
                        {item.issuer.toLowerCase().includes("leetcode") ? (
                          <LeetCodeIcon className="w-3 h-3 text-amber-400" />
                        ) : item.type === "Contest" ? (
                          <Trophy className="w-3 h-3 text-amber-400" />
                        ) : (
                          <Award className="w-3 h-3 text-blue-400" />
                        )}
                        {item.type}
                      </span>
                      <span className="text-[10px] font-semibold tabular-nums opacity-65">
                        {item.date}
                      </span>
                    </div>
                    <p className="text-sm font-bold leading-snug line-clamp-2 my-auto">
                      {item.title}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-blue-400 font-semibold truncate">
                      {item.issuer}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-blue-400">{item.issuer}</p>
                <h2 className="text-base sm:text-lg font-bold leading-snug">{item.title}</h2>
                <p className="text-[11px] tabular-nums opacity-65">{item.date}</p>
              </div>

              {item.summary && (
                <p className="text-xs opacity-75 leading-relaxed line-clamp-2">{item.summary}</p>
              )}
            </div>

            <div className="space-y-3">
              {item.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.skills.slice(0, 4).map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded-full text-[10px] tabular-nums bg-current/5 border border-current/10"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2.5 border-t border-current/10">
                <div className="flex flex-wrap items-center gap-3">
                  {driveLinks.viewUrl ? (
                    <a
                      href={driveLinks.viewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-blue-400 inline-flex items-center gap-1 hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        {driveLinks.isGoogleDrive ? "View certificate (Drive PDF)" : "View certificate"}
                      </span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : primaryViewUrl ? (
                    <a
                      href={primaryViewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-blue-400 inline-flex items-center gap-1 hover:underline"
                    >
                      <span>View certificate</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                  {item.linkedinPostUrl && item.linkedinPostUrl !== primaryViewUrl && (
                    <a
                      href={item.linkedinPostUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium opacity-75 inline-flex items-center gap-1 hover:text-blue-400 hover:opacity-100"
                    >
                      <LinkedinIcon className="w-3.5 h-3.5" />
                      <span>Post</span>
                    </a>
                  )}
                </div>

                {auth.authenticated && editMode && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setEditing(item);
                      }}
                      className="p-1.5 rounded-full bg-blue-500/20 text-blue-400"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-full bg-rose-500/20 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </LiquidCard>
          );
        })}
      </div>

      {/* Owner Add/Edit Modal */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEditing(null)}
            className="fixed inset-0 z-[97] bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSave}
              className="liquid-glass-strong rounded-3xl w-full max-w-lg p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">
                  {isNew ? "Add Certification / Achievement" : "Edit Item"}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="p-1.5 rounded-full hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                required
                value={editing.title || ""}
                onChange={(e) => setEditing((c) => ({ ...c, title: e.target.value }))}
                placeholder="Title (e.g., AWS Cloud Practitioner)"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={editing.issuer || ""}
                  onChange={(e) => setEditing((c) => ({ ...c, issuer: e.target.value }))}
                  placeholder="Issuer"
                  className="px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
                />
                <input
                  value={editing.date || ""}
                  onChange={(e) => setEditing((c) => ({ ...c, date: e.target.value }))}
                  placeholder="Date (2026)"
                  className="px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
                />
                <select
                  value={editing.type || "Certification"}
                  onChange={(e) =>
                    setEditing((c) => ({
                      ...c,
                      type: e.target.value as CertificationAchievement["type"],
                    }))
                  }
                  className="px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none bg-transparent"
                >
                  {TYPES.filter((t) => t !== "All").map((t) => (
                    <option key={t} value={t} className="text-black">
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={3}
                value={editing.summary || ""}
                onChange={(e) => setEditing((c) => ({ ...c, summary: e.target.value }))}
                placeholder="Summary / LinkedIn activity post highlights"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <input
                value={editing.imageUrl || ""}
                onChange={(e) => setEditing((c) => ({ ...c, imageUrl: e.target.value }))}
                placeholder="Certificate Image URL or Google Drive image link"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <input
                value={editing.pdfUrl || ""}
                onChange={(e) => setEditing((c) => ({ ...c, pdfUrl: e.target.value }))}
                placeholder="Google Drive PDF URL (e.g., https://drive.google.com/file/d/.../view)"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <input
                value={editing.linkedinPostUrl || ""}
                onChange={(e) => setEditing((c) => ({ ...c, linkedinPostUrl: e.target.value }))}
                placeholder="LinkedIn Post URL"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <input
                value={editing.credentialUrl || ""}
                onChange={(e) => setEditing((c) => ({ ...c, credentialUrl: e.target.value }))}
                placeholder="Credential / Verification URL (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <input
                value={(editing.skills || []).join(", ")}
                onChange={(e) =>
                  setEditing((c) => ({
                    ...c,
                    skills: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
                placeholder="Skills (comma-separated)"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-full liquid-pill text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold"
                >
                  Save
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
