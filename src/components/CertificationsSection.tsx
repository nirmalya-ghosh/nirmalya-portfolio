"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Issuer } from "./Issuer";
import { CredentialPreview } from "./CredentialPreview";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  ImagePlus,
  Layers,
  Maximize2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";
import { EditorialHeading } from "./EditorialHeading";
import { RevealBlock } from "./ScrollReveal";
import { LeetCodeIcon, LinkedinIcon } from "./BrandIcons";
import { CertificationAchievement } from "@/types/portfolio";
import { resolveCertificateImageUrl, resolveDrivePdfLinks } from "@/lib/drive-links";

const TYPES = ["All", "Certification", "Achievement", "Contest", "Hackathon"] as const;

function buildMarqueeHalfTrack(
  items: CertificationAchievement[],
  offset: number
): CertificationAchievement[] {
  if (items.length === 0) return [];
  const rotated = items.map((_, i) => items[(i + offset) % items.length]);
  const repeats = Math.max(2, Math.ceil(6 / rotated.length));
  const result: CertificationAchievement[] = [];
  for (let r = 0; r < repeats; r += 1) {
    result.push(...rotated);
  }
  return result;
}

async function compressCertificateFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxWidth = 1000;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function TypeBadgeIcon({
  item,
  className = "w-3.5 h-3.5",
}: {
  item: CertificationAchievement;
  className?: string;
}) {
  if (item.issuer.toLowerCase().includes("leetcode")) {
    return <LeetCodeIcon className={`${className} text-amber-400`} />;
  }
  if (item.type === "Contest") {
    return <Trophy className={`${className} text-amber-400`} />;
  }
  return <Award className={`${className} text-blue-400`} />;
}

function CertificateVisual({
  item,
  aspectClass = "aspect-[16/10]",
  compact = false,
  purePicture = false,
}: {
  item: CertificationAchievement;
  aspectClass?: string;
  compact?: boolean;
  purePicture?: boolean;
}) {
  const resolvedImg = resolveCertificateImageUrl(item.imageUrl, item.pdfUrl);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(resolvedImg && failedSrc !== resolvedImg);
  const driveLinks = resolveDrivePdfLinks(item.pdfUrl, item.credentialUrl);

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden rounded-2xl border border-current/15 bg-gradient-to-br from-blue-500/12 via-sky-400/10 to-indigo-500/14`}
    >
      {showImage ? (
        <>
          {compact ? (
            <CredentialPreview
              src={resolvedImg!}
              alt={`${item.title} certificate`}
              sizes="(min-width: 768px) 300px, (min-width: 640px) 270px, 220px"
              onError={() => setFailedSrc(resolvedImg)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover/cert:scale-105"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- full original in the detail dialog
            <img
              src={resolvedImg!}
              alt={`${item.title} certificate`}
              decoding="async"
              fetchPriority="high"
              onError={() => setFailedSrc(resolvedImg)}
              className="h-full w-full object-cover"
            />
          )}
          {!purePicture && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
          )}
        </>
      ) : (
        <div className="relative flex h-full w-full flex-col justify-between p-4 sm:p-5 select-none">
          {/* Decorative guilloche seal watermark */}
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full border border-blue-400/25 bg-blue-400/10 blur-[1px]" />
          <div className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full border border-dashed border-sky-400/35" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="liquid-pill px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5">
              <TypeBadgeIcon item={item} className="w-3 h-3" />
              <span>{item.type}</span>
            </span>
            <span className="text-[10px] font-bold tabular-nums opacity-70">{item.date}</span>
          </div>

          <div className="relative z-10 space-y-1 my-auto py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-400 truncate">
              {item.issuer}
            </p>
            <h4
              className={`font-extrabold tracking-tight leading-snug ${
                compact ? "text-sm line-clamp-2" : "text-base sm:text-lg line-clamp-3"
              }`}
            >
              {item.title}
            </h4>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-current/10">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium opacity-75">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>Credential</span>
            </span>
            {driveLinks.viewUrl && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400">
                <FileText className="w-3 h-3" />
                <span>PDF Ready</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Top/Bottom overlay chips when real image is shown (hidden in purePicture marquee mode) */}
      {showImage && !purePicture && (
        <>
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="liquid-glass-strong px-2.5 py-1 rounded-full text-[10px] font-semibold inline-flex items-center gap-1">
              <TypeBadgeIcon item={item} className="w-3 h-3" />
              <span>{item.type}</span>
            </span>
            {driveLinks.viewUrl && (
              <span className="liquid-glass-strong px-2 py-0.5 rounded-full text-[10px] font-semibold text-blue-400 inline-flex items-center gap-1">
                <FileText className="w-3 h-3" />
                <span>PDF</span>
              </span>
            )}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-white">
            <p className="text-[10px] uppercase tracking-wider text-sky-200 font-semibold truncate">
              {item.issuer} · {item.date}
            </p>
          </div>
        </>
      )}

      {/* Subtle hover inspect affordance */}
      {!purePicture && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover/cert:opacity-100 transition-opacity duration-200">
          <span className="liquid-glass-strong px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-lg">
            <Maximize2 className="w-3 h-3 text-blue-400" />
            <span>Inspect &amp; PDF View</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function CertificationsSection() {
  const {
    content,
    certifications,
    reducedMotion,
    setCertifications,
    auth,
    editMode,
    notify,
  } = usePortfolio();

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showDirectory, setShowDirectory] = useState(false);
  const [typeFilter, setTypeFilter] = useState<(typeof TYPES)[number]>("All");
  const [inlinePdfPreview, setInlinePdfPreview] = useState(false);

  // A moving track clips native lazy loading at its edges. Warm the next two
  // cards on either side, but only while the gallery is near the viewport.
  useEffect(() => {
    const rows = document.querySelectorAll("#certifications .cert-marquee-row");
    const observers = Array.from(rows, row => {
      const cards = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const image = entry.target as HTMLImageElement;
          image.loading = "eager";
          cards.unobserve(image);
        }
      }, { root: row, rootMargin: "0px 640px" });
      const section = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          row.querySelectorAll('img[loading="lazy"]').forEach(img => cards.observe(img));
        } else cards.disconnect();
      }, { rootMargin: "900px 0px" });
      section.observe(row);
      return { cards, section };
    });
    return () => observers.forEach(({ cards, section }) => {
      cards.disconnect();
      section.disconnect();
    });
  }, [certifications, reducedMotion]);

  // Owner Add/Edit Modal State
  const [editing, setEditing] = useState<Partial<CertificationAchievement> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

  const filteredCerts = useMemo(() => {
    if (typeFilter === "All") return certifications;
    return certifications.filter((c) => c.type === typeFilter);
  }, [certifications, typeFilter]);

  const activeCert = useMemo(() => {
    if (!modalOpen || certifications.length === 0) return null;
    return (
      certifications.find((c) => c.id === selectedId) ||
      filteredCerts[0] ||
      certifications[0]
    );
  }, [modalOpen, certifications, filteredCerts, selectedId]);

  const row1Items = useMemo(() => {
    if (certifications.length >= 4) {
      return certifications.slice(0, Math.ceil(certifications.length / 2));
    }
    return buildMarqueeHalfTrack(certifications, 0);
  }, [certifications]);

  const row2Items = useMemo(() => {
    if (certifications.length >= 4) {
      return certifications.slice(Math.ceil(certifications.length / 2));
    }
    return buildMarqueeHalfTrack(certifications, certifications.length > 1 ? 1 : 0);
  }, [certifications]);

  const row1Duration = `${Math.max(32, row1Items.length * 4)}s`;
  const row2Duration = `${Math.max(36, row2Items.length * 4.2)}s`;

  const openFromCard = (cert: CertificationAchievement) => {
    setSelectedId(cert.id);
    setShowDirectory(false);
    setTypeFilter("All");
    setInlinePdfPreview(false);
    setModalOpen(true);
  };

  const stepSelection = (delta: -1 | 1) => {
    if (certifications.length <= 1 || !activeCert) return;
    const idx = certifications.findIndex((c) => c.id === activeCert.id);
    const nextIdx = (idx + delta + certifications.length) % certifications.length;
    setSelectedId(certifications[nextIdx].id);
    setInlinePdfPreview(false);
  };

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalOpen(false);
      } else if (e.key === "ArrowRight") {
        if (certifications.length > 1 && activeCert) {
          const idx = certifications.findIndex((c) => c.id === activeCert.id);
          setSelectedId(certifications[(idx + 1) % certifications.length].id);
          setInlinePdfPreview(false);
        }
      } else if (e.key === "ArrowLeft") {
        if (certifications.length > 1 && activeCert) {
          const idx = certifications.findIndex((c) => c.id === activeCert.id);
          setSelectedId(
            certifications[(idx - 1 + certifications.length) % certifications.length].id
          );
          setInlinePdfPreview(false);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, certifications, activeCert]);

  const startCreate = () => {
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
  };

  const startEdit = (cert: CertificationAchievement) => {
    setIsNew(false);
    setEditing({ ...cert });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const method = isNew ? "POST" : "PATCH";
      const res = await fetch("/api/certifications", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.certifications)) {
          setCertifications(data.certifications);
        }
        if (data.certification?.id) {
          setSelectedId(data.certification.id);
        }
        setEditing(null);
        notify(isNew ? "Certificate added!" : "Certificate updated!", "success");
      } else {
        notify(data.error || "Unauthorized", "error");
      }
    } catch {
      notify("Network error saving certificate", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/certifications?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) {
      if (Array.isArray(data.certifications)) {
        setCertifications(data.certifications);
        if (selectedId === id) {
          setSelectedId(data.certifications[0]?.id ?? null);
        }
      }
      notify("Certificate removed", "info");
    } else {
      notify(data.error || "Unauthorized", "error");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await compressCertificateFile(file);
      setEditing((c) => (c ? { ...c, imageUrl: dataUrl } : c));
      notify("Certificate image attached cleanly!", "success");
    } catch {
      notify("Could not process image file", "error");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const activeDriveLinks = activeCert
    ? resolveDrivePdfLinks(activeCert.pdfUrl, activeCert.credentialUrl)
    : { viewUrl: null, embedUrl: null, isGoogleDrive: false };

  return (
    <section id="certifications" className={modalOpen ? "space-y-6 cert-paused" : "space-y-6"}>
      <RevealBlock variant="clip-up">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs tabular-nums uppercase tracking-[0.2em] text-blue-400 flex items-center gap-2">
              <span>{content.sectionCopy?.certificationsEyebrow || "CREDENTIALS & RECOGNITION"}</span>
              {auth.authenticated && editMode && (
                <button
                  type="button"
                  onClick={startCreate}
                  className="px-2.5 py-0.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow transition"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Certificate</span>
                </button>
              )}
            </p>

            <Link
              href="/achievements"
              className="group inline-flex flex-wrap items-center gap-3 text-left focus:outline-none"
              title="Open all Certifications on dedicated page"
            >
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight transition-transform group-hover:translate-x-0.5">
                <EditorialHeading
                  text={content.sectionCopy?.certificationsHeading || "Certifications."}
                />
              </h2>
              <span className="liquid-pill px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 group-hover:ring-2 group-hover:ring-blue-400/50 transition">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>{certifications.length} records</span>
                <ArrowRight className="w-3 h-3 opacity-75 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/achievements"
              className="liquid-glass-blue glass-shimmer px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span>View All ({certifications.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {auth.authenticated && editMode && (
              <button
                type="button"
                onClick={startCreate}
                className="liquid-pill px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 hover:bg-white/10 transition"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Add New</span>
              </button>
            )}
          </div>
        </div>
      </RevealBlock>

      {/* Dual Opposing Marquee Showcase (Borderless Stage, Always Playing) */}
      <RevealBlock variant="blur-focus">
        <div className="space-y-4 overflow-hidden">
          {certifications.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Award className="w-8 h-8 mx-auto text-blue-400 opacity-75" />
              <p className="text-sm font-semibold">No certifications added yet.</p>
              {auth.authenticated && editMode && (
                <button
                  type="button"
                  onClick={startCreate}
                  className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Certificate</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-end gap-2">
                {([-1,1] as const).map(dir=><button type="button" key={dir} className="liquid-pill rounded-full p-2" aria-label={dir===1?"Next certificate":"Previous certificate"} onClick={()=>{
                  const tracks=document.querySelectorAll<HTMLElement>("#certifications .cert-marquee-track");
                  if(!tracks[0])return;
                  tracks.forEach((track,i)=>{
                    const anim=track.getAnimations()[0];
                    if(!anim){track.parentElement?.scrollBy({left:dir*240});return;}
                    const duration=Number(anim.effect?.getTiming().duration);
                    const jump=duration*2/track.childElementCount;
                    anim.currentTime=(Number(anim.currentTime)+dir*(i===0?-1:1)*jump+duration)%duration;
                  });
                }}>{dir===1?<ChevronRight size={18}/>:<ChevronLeft size={18}/>}</button>)}
              </div>
              {/* Row 1: Left -> Right Seamless Infinite Stream */}
              <div className="cert-marquee-row cert-marquee-mask overflow-hidden py-1">
                <div
                  className="cert-marquee-track cert-marquee-ltr"
                  style={{ ["--marquee-duration" as string]: row1Duration }}
                >
                  {[...row1Items, ...row1Items].map((item, idx) => (
                    <div key={`r1-${item.id}-${idx}`} className="pr-4 shrink-0">
                      <button
                        type="button"
                        aria-label={item.issuer+" · "+item.title} onClick={() => openFromCard(item)}
                        className="group/cert block w-[220px] sm:w-[270px] md:w-[300px] p-[1.5px] rounded-2xl cert-moving-border text-left shadow-lg transition-transform duration-300 hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-blue-400/60"
                      >
                        <div className="rounded-[14.5px] overflow-hidden bg-white/80 dark:bg-slate-950/70">
                          <CertificateVisual item={item} compact purePicture />
                          <span className="block bg-[var(--glass-bg-strong)] p-2 text-[var(--text-primary)]"><Issuer name={item.issuer}/></span>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Row 2: Right -> Left Seamless Infinite Stream (Opposite Direction) */}
              <div className="cert-marquee-row cert-marquee-mask overflow-hidden py-1">
                <div
                  className="cert-marquee-track cert-marquee-rtl"
                  style={{ ["--marquee-duration" as string]: row2Duration }}
                >
                  {[...row2Items, ...row2Items].map((item, idx) => (
                    <div key={`r2-${item.id}-${idx}`} className="pr-4 shrink-0">
                      <button
                        type="button"
                        aria-label={item.issuer+" · "+item.title} onClick={() => openFromCard(item)}
                        className="group/cert block w-[220px] sm:w-[270px] md:w-[300px] p-[1.5px] rounded-2xl cert-moving-border text-left shadow-lg transition-transform duration-300 hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-blue-400/60"
                      >
                        <div className="rounded-[14.5px] overflow-hidden bg-white/80 dark:bg-slate-950/70">
                          <CertificateVisual item={item} compact purePicture />
                          <span className="block bg-[var(--glass-bg-strong)] p-2 text-[var(--text-primary)]"><Issuer name={item.issuer}/></span>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </RevealBlock>

      {/* CERTIFICATIONS DETAIL & GOOGLE DRIVE PDF POPUP WINDOW */}
      <AnimatePresence>
        {modalOpen && activeCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[95] bg-black/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Certification Details"
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-strong rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
            >
              {/* Modal Top Bar */}
              <div className="px-4 sm:px-6 py-3.5 border-b border-current/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="liquid-pill p-2 rounded-xl text-blue-400 shrink-0">
                    <Award className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-blue-400 font-semibold">
                      {showDirectory
                        ? `All Certifications (${certifications.length})`
                        : "Certification Inspector"}
                    </p>
                    <h3 className="text-sm sm:text-base font-bold truncate">
                      {activeCert.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDirectory((s) => !s)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                      showDirectory ? "liquid-active-droplet" : "liquid-pill hover:bg-white/10"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 text-blue-400" />
                    <span>{showDirectory ? "Hide List" : `All (${certifications.length})`}</span>
                  </button>

                  {certifications.length > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepSelection(-1)}
                        className="liquid-pill p-1.5 rounded-full hover:bg-white/10"
                        aria-label="Previous certification"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepSelection(1)}
                        className="liquid-pill p-1.5 rounded-full hover:bg-white/10"
                        aria-label="Next certification"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {auth.authenticated && editMode && (
                    <button
                      type="button"
                      onClick={startCreate}
                      className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Add</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="liquid-pill p-1.5 rounded-full hover:bg-white/10"
                    aria-label="Close popup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div
                  className={`grid gap-5 ${
                    showDirectory ? "lg:grid-cols-12" : "grid-cols-1"
                  }`}
                >
                  {/* Optional All-Certifications Directory Sidebar (opened when clicking heading or toggle) */}
                  {showDirectory && (
                    <div className="lg:col-span-4 space-y-3 border-b lg:border-b-0 lg:border-r border-current/10 pb-4 lg:pb-0 lg:pr-4">
                      <div className="flex flex-wrap gap-1.5">
                        {TYPES.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTypeFilter(t)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                              typeFilter === t
                                ? "bg-blue-600 text-white"
                                : "liquid-pill hover:bg-white/10"
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2 max-h-[260px] lg:max-h-[460px] overflow-y-auto pr-1">
                        {filteredCerts.map((item) => {
                          const isSelected = item.id === activeCert.id;
                          const itemDrive = resolveDrivePdfLinks(item.pdfUrl, item.credentialUrl);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setSelectedId(item.id);
                                setInlinePdfPreview(false);
                              }}
                              className={`w-full rounded-2xl p-3 text-left transition flex items-start justify-between gap-2.5 border ${
                                isSelected
                                  ? "liquid-active-droplet ring-2 ring-blue-400/60"
                                  : "liquid-glass-droplet opacity-85 hover:opacity-100"
                              }`}
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-1.5 text-[10px] font-semibold opacity-75">
                                  <TypeBadgeIcon item={item} className="w-3 h-3" />
                                  <span>{item.type}</span>
                                  <span>·</span>
                                  <span>{item.date}</span>
                                </div>
                                <p className="text-xs font-bold leading-snug line-clamp-2">
                                  {item.title}
                                </p>
                                <p className="text-[11px] opacity-70 truncate">{item.issuer}</p>
                              </div>
                              {itemDrive.viewUrl && (
                                <span
                                  className="shrink-0 mt-0.5 text-blue-400"
                                  title="PDF available"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Selected Certificate Details + Visual/PDF Preview */}
                  <div
                    className={`${
                      showDirectory ? "lg:col-span-8" : "grid lg:grid-cols-12 gap-6"
                    } space-y-5`}
                  >
                    <div
                      className={`${
                        showDirectory ? "space-y-3" : "lg:col-span-7 space-y-3"
                      }`}
                    >
                      {inlinePdfPreview && activeDriveLinks.embedUrl ? (
                        <div className="space-y-2">
                          <div className="rounded-2xl overflow-hidden border border-current/15 bg-black/10 aspect-[16/11]">
                            <iframe
                              src={activeDriveLinks.embedUrl}
                              title={`${activeCert.title} PDF Preview`}
                              className="w-full h-full"
                              allow="autoplay"
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] opacity-75">
                            <span>Google Drive PDF Preview</span>
                            <button
                              type="button"
                              onClick={() => setInlinePdfPreview(false)}
                              className="font-semibold text-blue-400 hover:underline"
                            >
                              Back to Certificate Image
                            </button>
                          </div>
                        </div>
                      ) : (
                        <CertificateVisual
                          item={activeCert}
                          aspectClass="aspect-[16/10]"
                        />
                      )}
                    </div>

                    <div
                      className={`${
                        showDirectory ? "space-y-4" : "lg:col-span-5 flex flex-col justify-between gap-5"
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="liquid-pill px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
                            <TypeBadgeIcon item={activeCert} className="w-3.5 h-3.5" />
                            <span>{activeCert.type}</span>
                          </span>
                          <span className="text-xs font-semibold tabular-nums opacity-75">
                            Issued {activeCert.date}
                          </span>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-blue-400">
                            {activeCert.issuer}
                          </p>
                          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
                            {activeCert.title}
                          </h2>
                        </div>

                        <p className="text-sm opacity-85 leading-relaxed">
                          {activeCert.summary ||
                            "Certification and engineering milestone."}
                        </p>

                        {activeCert.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {activeCert.skills.map((s) => (
                              <span
                                key={s}
                                className="liquid-pill px-2.5 py-1 rounded-full text-[11px] font-medium"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Primary Action Bar — Direct Google Drive PDF View + Inline Preview + Verify */}
                      <div className="space-y-3 pt-4 border-t border-current/10">
                        <div className="flex flex-wrap items-center gap-2.5">
                          {activeDriveLinks.viewUrl ? (
                            <a
                              href={activeDriveLinks.viewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="liquid-glass-blue glass-shimmer px-4 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2"
                            >
                              <FileText className="w-4 h-4" />
                              <span>
                                {activeDriveLinks.isGoogleDrive
                                  ? "PDF View (Google Drive)"
                                  : "Open Certificate PDF"}
                              </span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <div className="liquid-pill px-3.5 py-2 rounded-full text-xs opacity-75 inline-flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5" />
                              <span>PDF View not linked yet</span>
                            </div>
                          )}

                          {activeDriveLinks.embedUrl && (
                            <button
                              type="button"
                              onClick={() => setInlinePdfPreview((v) => !v)}
                              className="liquid-pill px-3.5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/10 transition"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-400" />
                              <span>{inlinePdfPreview ? "Show Image" : "Quick Preview"}</span>
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {activeCert.credentialUrl?.startsWith("https://") && (
                              <a
                                href={activeCert.credentialUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="credential-link liquid-pill px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 hover:bg-white/10 transition"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Verify Credential</span>
                              </a>
                            )}
                            {activeCert.linkedinPostUrl && (
                              <a
                                href={activeCert.linkedinPostUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="liquid-pill px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 hover:bg-white/10 transition"
                              >
                                <LinkedinIcon className="w-3.5 h-3.5 text-blue-400" />
                                <span>LinkedIn Post</span>
                              </a>
                            )}
                          </div>

                          {auth.authenticated && editMode && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEdit(activeCert)}
                                className="px-3 py-1.5 rounded-full bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit / Attach PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(activeCert.id)}
                                className="p-1.5 rounded-full bg-rose-500/20 text-rose-400 hover:bg-rose-500/30"
                                title="Delete Certificate"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* OWNER ADD / EDIT CERTIFICATION MODAL (with Image Upload + Google Drive PDF URL) */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEditing(null)}
            className="fixed inset-0 z-[98] bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSave}
              className="liquid-glass-strong rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">
                  {isNew ? "Add Certification" : "Edit Certification"}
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
                placeholder="Certificate Title (e.g., AWS Cloud Practitioner)"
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

              {/* Certificate Image URL + Direct File Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold opacity-80 block">
                  Certificate Image (URL, Google Drive image link, or Upload)
                </label>
                <div className="flex gap-2">
                  <input
                    value={editing.imageUrl || ""}
                    onChange={(e) => setEditing((c) => ({ ...c, imageUrl: e.target.value }))}
                    placeholder="https://... or Google Drive share link"
                    className="flex-1 px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
                  />
                  <label className="liquid-pill px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 hover:bg-white/10 shrink-0">
                    <ImagePlus className="w-4 h-4 text-blue-400" />
                    <span>{uploadingImg ? "Loading..." : "Upload"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Google Drive PDF View Link */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold opacity-80 block">
                  Google Drive PDF Link (opens directly in Google Drive View)
                </label>
                <input
                  value={editing.pdfUrl || ""}
                  onChange={(e) => setEditing((c) => ({ ...c, pdfUrl: e.target.value }))}
                  placeholder="https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing"
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
                />
              </div>

              <textarea
                rows={3}
                value={editing.summary || ""}
                onChange={(e) => setEditing((c) => ({ ...c, summary: e.target.value }))}
                placeholder="Summary / Certification highlights"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <input
                value={editing.credentialUrl || ""}
                onChange={(e) => setEditing((c) => ({ ...c, credentialUrl: e.target.value }))}
                placeholder="Official Verification URL (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl liquid-pill text-sm outline-none"
              />

              <input
                value={editing.linkedinPostUrl || ""}
                onChange={(e) => setEditing((c) => ({ ...c, linkedinPostUrl: e.target.value }))}
                placeholder="LinkedIn Post URL (optional)"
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

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-full liquid-pill text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Certificate"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
