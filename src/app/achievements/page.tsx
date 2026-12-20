"use client";

import { Issuer } from "@/components/Issuer";
import Link from "next/link";
import { CredentialPreview } from "@/components/CredentialPreview";
import { useAnimatedFilter } from "@/components/useAnimatedFilter";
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
  const [filter, setFilter, gridRef] = useAnimatedFilter<(typeof TYPES)[number]>("All");
  const [editing, setEditing] = useState<Partial<CertificationAchievement> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<CertificationAchievement | null>(null);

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

        <div className="flex flex-wrap gap-2">
          <Link href="/research" className="liquid-pill rounded-full px-4 py-2.5 text-xs font-semibold">Research & technical notes</Link>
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

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Achievement highlights">
        <LiquidCard className="spotlight p-5">
          <Trophy className="gold-icon" />
          <h2 className="my-2 text-xl font-bold">Echelon 2026 · Winner</h2>
          <p className="mb-4 text-sm">Team Decoders built StructureX to explain infrastructure risk across four signals.</p>
          <Link href="/projects/structure-x" className="text-sm font-semibold underline">Explore StructureX</Link>
        </LiquidCard>
        <LiquidCard className="spotlight p-5">
          <Award className="gold-icon" />
          <h2 className="my-2 text-xl font-bold">LeetCode Knight</h2>
          <p className="mb-4 text-sm">Competitive programming and algorithm practice.</p>
          <a className="text-sm font-semibold underline" href="https://leetcode.com/u/nirmalya2127/">View contest profile</a>
        </LiquidCard>
      </section>
      <section id="recognition" aria-labelledby="recognition-heading" className="scroll-mt-24 space-y-3">
        <h2 id="recognition-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          <EditorialHeading text="Honors & Recognition" />
        </h2>
        <LiquidCard className="spotlight grid min-w-0 items-center gap-5 p-4 sm:grid-cols-[minmax(0,1fr)_11rem] sm:p-6" tilt={false}>
          <div className="min-w-0 space-y-4">
            <div className="flex min-w-0 items-start gap-3">
              <Award aria-hidden="true" className="mt-1 size-6 shrink-0 text-blue-600 dark:text-sky-400" />
              <div className="min-w-0 space-y-1.5">
                <h3 className="text-lg font-bold">NASA Letter of Recognition</h3>
                <p className="text-xs font-medium opacity-70">
                  NASA Office of the Chief Information Officer · <time dateTime="2026-06-11">June 11, 2026</time>
                </p>
                <p className="max-w-xl text-sm leading-relaxed opacity-80">
                  NASA recognized my work as an independent security researcher for responsibly reporting a security vulnerability through its Vulnerability Disclosure Policy.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/achievements/nasa-letter-of-recognition.jpg"
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-blue inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold"
              >
                <FileText aria-hidden="true" className="size-4 shrink-0" />
                View full letter
              </a>
              <a
                href="https://www.linkedin.com/posts/nirmalya-ghosh-422569377_nasa-cybersecurity-bugbounty-ugcPost-7472609042784436224-9ODX/"
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-pill inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold"
              >
                <LinkedinIcon className="size-4 shrink-0" />
                LinkedIn post
              </a>
            </div>
          </div>
          <a
            href="/achievements/nasa-letter-of-recognition.jpg"
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto block w-full max-w-48 rounded-xl border border-current/15 p-1"
          >
            <CredentialPreview
              src="/achievements/nasa-letter-of-recognition.jpg"
              alt="NASA’s June 11, 2026 Letter of Recognition addressed to Nirmalya Ghosh"
              sizes="192px"
              className="h-auto w-full rounded-lg"
            />
          </a>
        </LiquidCard>
      </section>

      {/* Category Filter */}
      <div role="group" aria-label="Filter achievements" className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={filter === t}
            onClick={() => setFilter(t)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
              filter === t ? "bg-blue-600 text-white" : "liquid-pill hover:bg-white/10"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Adaptive Grid: 1-col Mobile, 2-col Tablet, 3-col Desktop — Liquid Glass Reference Cards */}
      <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => {
          const previewImg = resolveCertificateImageUrl(item.imageUrl, item.pdfUrl);
          return (
            <LiquidCard
              key={item.id}
              className="spotlight p-4 flex flex-col justify-between gap-3.5 group transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="flex flex-col gap-3.5">
                {/* Top Framed Certificate Preview */}
                <div className="relative liquid-glass-droplet rounded-xl p-2 aspect-[16/10] flex items-center justify-center overflow-hidden">
                  {previewImg ? (
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="w-full h-full flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-400/60 rounded-lg"
                      title="Click to view full certificate"
                    >
                      <CredentialPreview
                        src={previewImg}
                        alt={`${item.title} certificate`}
                        sizes="(min-width: 1024px) 310px, (min-width: 640px) 45vw, 90vw"
                        className="w-full h-full object-contain rounded-lg block transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="w-full h-full p-4 flex flex-col justify-between text-left"
                    >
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
                      </div>
                      <p className="text-xs font-semibold opacity-80 line-clamp-2">{item.title}</p>
                    </button>
                  )}

                  {auth.authenticated && editMode && (
                    <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsNew(false);
                          setEditing(item);
                        }}
                        className="p-1.5 rounded-full bg-blue-600/90 text-white shadow"
                        title="Edit Certificate"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDelete(item.id);
                        }}
                        className="p-1.5 rounded-full bg-rose-600/90 text-white shadow"
                        title="Delete Certificate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div className="flex flex-col gap-1 px-0.5">
                  <Issuer name={item.issuer} />
                  <h3 className="text-sm sm:text-base font-bold leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs opacity-70">{item.date}</p>
                </div>
              </div>

              {/* Footer Action */}
              <div className="px-0.5 pt-1 border-t border-white/20 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline focus:outline-none py-0.5"
                >
                  <span>View certificate</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </LiquidCard>
          );
        })}
      </div>

      {/* Full-Size Certificate Lightbox */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-[96] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-strong rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-current/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {lightboxItem.credentialUrl?.startsWith("https://") && <a className="credential-link inline-flex items-center gap-2 text-xs font-semibold" href={lightboxItem.credentialUrl}>Check credential</a>}
                  {(() => {
                    const drive = resolveDrivePdfLinks(
                      lightboxItem.pdfUrl,
                      lightboxItem.credentialUrl
                    );
                    return drive.viewUrl ? (
                      <a
                        href={drive.viewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="liquid-glass-blue px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Open in Google Drive</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null;
                  })()}
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  className="liquid-pill p-1.5 rounded-full hover:bg-white/10"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 sm:p-5 overflow-y-auto flex items-center justify-center">
                {(() => {
                  const fullImg = resolveCertificateImageUrl(
                    lightboxItem.imageUrl,
                    lightboxItem.pdfUrl
                  );
                  return fullImg ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={fullImg}
                      alt={`${lightboxItem.title} certificate`}
                      decoding="async"
                      fetchPriority="high"
                      className="credential-zoom max-w-full max-h-[78vh] w-auto h-auto object-contain rounded-xl"
                    />
                  ) : (
                    <p className="text-sm font-semibold py-8">{lightboxItem.title}</p>
                  );
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
