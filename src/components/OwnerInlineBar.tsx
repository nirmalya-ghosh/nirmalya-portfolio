"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Mail, Pencil, Plus, Save, Shield, Trash2, X } from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";
import { getSkillProficiency, SKILL_ICON_OPTIONS, SkillIconBadge } from "./SkillIcons";
import { BuildProcessStep, ContactMessage, SkillItem } from "@/types/portfolio";

import { Insights } from "./Insights";

const EDITOR_TABS = [
  "Hero & Bio",
  "Headings & Footer",
  "Now & Pillars",
  "How I Build",
  "Education",
  "Skills",
  "Contact & Links",
  "Inbox",
  "Insights",
] as const;

export function OwnerInlineBar() {
  const { auth, editMode, logoutOwner, content, setContent, notify, setAuthModalOpen } =
    usePortfolio();
  const [studioOpen, setStudioOpen] = useState(false);
  const [tab, setTab] = useState<(typeof EDITOR_TABS)[number]>("Hero & Bio");
  const [saving, setSaving] = useState(false);
  const [inboxMessages, setInboxMessages] = useState<ContactMessage[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);

  useEffect(() => {
    if (!studioOpen || tab !== "Inbox" || !auth.authenticated) return;
    const timer=setTimeout(()=>{setLoadingInbox(true);
    fetch("/api/contact", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((d: { messages?: ContactMessage[] }) => {
        setInboxMessages(Array.isArray(d.messages) ? d.messages : []);
      })
      .catch(() => setInboxMessages([]))
      .finally(() => setLoadingInbox(false));},0);
    return ()=>clearTimeout(timer);
  }, [studioOpen, tab, auth.authenticated]);

  const exitAndLockStudio = async () => {
    setStudioOpen(false);
    await logoutOwner();
  };

  useEffect(() => {
    const onOpenStudio = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: string }>).detail;
      if (detail?.tab && EDITOR_TABS.includes(detail.tab as (typeof EDITOR_TABS)[number])) {
        setTab(detail.tab as (typeof EDITOR_TABS)[number]);
      }
      setStudioOpen(true);
    };
    window.addEventListener("ng:open-studio", onOpenStudio);
    return () => window.removeEventListener("ng:open-studio", onOpenStudio);
  }, []);

  useEffect(() => {
    if (!studioOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setStudioOpen(false);
        void logoutOwner();
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [studioOpen, logoutOwner]);

  if (!auth.authenticated) return null;

  const sectionCopy = content.sectionCopy || {
    proofEyebrow: "LIVE PROGRESS TRACKER",
    proofHeading: "Code, commits & consistency.",
    featuredEyebrow: "Selected Work",
    featuredHeading: "Featured",
    aboutEyebrow: "ABOUT ME",
    aboutHeading: "Beyond the ordinary.",
    skillsEyebrow: "TECH STACK & CAPABILITIES",
    skillsHeading: "My Toolkit",
    educationEyebrow: "Academic Path",
    educationHeading: "Education & Direction",
    contactEyebrow: "Open for Work",
    contactHeading: "Get In Touch",
    contactDescription:
      "Ready for internships and collaborations in AI/ML, full-stack software engineering, and security-aware systems.",
    footerText: "© nirmalya",
  };

  const updateSectionCopy = (key: keyof typeof sectionCopy, value: string) => {
    setContent((c) => ({
      ...c,
      sectionCopy: {
        ...sectionCopy,
        ...(c.sectionCopy || {}),
        [key]: value,
      },
    }));
  };

  const saveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/portfolio", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      if (res.ok) {
        notify("All website writings saved! Click Exit & Lock Studio when finished.", "success");
      } else {
        notify("Unauthorized or failed to save content", "error");
      }
    } catch {
      notify("Error saving site content", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed bottom-16 sm:bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 z-[75] flex items-center gap-2">
        {editMode && (
          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            className="liquid-glass-strong px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 bg-emerald-600/90 text-white shadow-xl hover:scale-[1.02] transition whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit All Website Writings
          </button>
        )}
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="liquid-glass-strong px-3.5 py-2.5 rounded-full text-xs font-medium flex items-center gap-1.5"
        >
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span>Owner</span>
        </button>
      </div>

      <AnimatePresence>
        {studioOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => void exitAndLockStudio()}
            className="fixed inset-0 z-[96] bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.form
              role="dialog"
              aria-modal="true"
              aria-label="Edit All Website Writings"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={tab === "Insights" ? event => event.preventDefault() : saveContent}
              className="liquid-glass-strong rounded-3xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-current/10 flex items-center justify-between shrink-0">
                <div>
                  <p className="text-[11px] tabular-nums uppercase tracking-widest text-emerald-400">
                    Verified Owner Studio (2-Step MFA)
                  </p>
                  <h3 className="text-lg font-bold">Edit All Website Writings & Links</h3>
                </div>
                <button
                  type="button"
                  onClick={() => void exitAndLockStudio()}
                  className="p-1.5 rounded-full hover:bg-current/10"
                  aria-label="Close & lock editor"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Editor Tabs */}
              <div className="px-6 py-2.5 border-b border-current/10 flex flex-wrap gap-1.5 shrink-0">
                {EDITOR_TABS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      tab === t
                        ? "bg-blue-600 text-white"
                        : "bg-current/10 hover:bg-current/15"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Scrollable Body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-4">
                {tab === "Hero & Bio" && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Brand Mark
                      </label>
                      <input
                        value={content.brandMark}
                        onChange={(e) => setContent((c) => ({ ...c, brandMark: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Full Name
                      </label>
                      <input
                        value={content.fullName}
                        onChange={(e) => setContent((c) => ({ ...c, fullName: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Profile Badge / Eyebrow
                      </label>
                      <input
                        value={content.eyebrow}
                        onChange={(e) => setContent((c) => ({ ...c, eyebrow: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Availability Pill
                      </label>
                      <input
                        value={content.availabilityText}
                        onChange={(e) =>
                          setContent((c) => ({ ...c, availabilityText: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Hero Headline
                      </label>
                      <input
                        value={content.headline}
                        onChange={(e) => setContent((c) => ({ ...c, headline: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Hero Subheadline
                      </label>
                      <textarea
                        rows={2}
                        value={content.subheadline}
                        onChange={(e) =>
                          setContent((c) => ({ ...c, subheadline: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        About Lead / Statement
                      </label>
                      <input
                        value={content.aboutLead || ""}
                        onChange={(e) =>
                          setContent((c) => ({ ...c, aboutLead: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        About Me (Paragraphs separated by blank line)
                      </label>
                      <textarea
                        rows={6}
                        value={content.aboutParagraphs.join("\n\n")}
                        onChange={(e) =>
                          setContent((c) => ({
                            ...c,
                            aboutParagraphs: e.target.value
                              .split(/\n\s*\n/)
                              .map((p) => p.trim())
                              .filter(Boolean),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        About Highlights (Comma-separated pills)
                      </label>
                      <input
                        value={(content.aboutHighlights || []).join(", ")}
                        onChange={(e) =>
                          setContent((c) => ({
                            ...c,
                            aboutHighlights: e.target.value
                              .split(",")
                              .map((t) => t.trim())
                              .filter(Boolean),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-2 pt-1">
                      <label className="text-[11px] tabular-nums opacity-70 block">
                        Quick-Facts Bento Tiles
                      </label>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {(content.quickFacts || []).map((fact, idx) => (
                          <div
                            key={fact.id}
                            className={`rounded-2xl bg-current/5 border border-current/10 p-3 space-y-1.5 ${
                              fact.spanFull ? "sm:col-span-2" : ""
                            }`}
                          >
                            <div className="flex gap-2">
                              <input
                                value={fact.label}
                                placeholder="Label"
                                onChange={(e) =>
                                  setContent((c) => ({
                                    ...c,
                                    quickFacts: (c.quickFacts || []).map((f, i) =>
                                      i === idx ? { ...f, label: e.target.value } : f
                                    ),
                                  }))
                                }
                                className="w-1/3 px-2.5 py-1 rounded-lg bg-current/10 border border-current/15 text-[11px] font-semibold outline-none"
                              />
                              <input
                                value={fact.value}
                                placeholder="Value"
                                onChange={(e) =>
                                  setContent((c) => ({
                                    ...c,
                                    quickFacts: (c.quickFacts || []).map((f, i) =>
                                      i === idx ? { ...f, value: e.target.value } : f
                                    ),
                                  }))
                                }
                                className="flex-1 px-2.5 py-1 rounded-lg bg-current/10 border border-current/15 text-xs font-semibold outline-none"
                              />
                            </div>
                            <input
                              value={fact.detail}
                              placeholder="Detail subtitle"
                              onChange={(e) =>
                                setContent((c) => ({
                                  ...c,
                                  quickFacts: (c.quickFacts || []).map((f, i) =>
                                    i === idx ? { ...f, detail: e.target.value } : f
                                  ),
                                }))
                              }
                              className="w-full px-2.5 py-1 rounded-lg bg-current/10 border border-current/15 text-[11px] outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {tab === "Headings & Footer" && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {(
                      [
                        ["proofEyebrow", "Proof Eyebrow"],
                        ["proofHeading", "Proof Heading"],
                        ["featuredEyebrow", "Featured Eyebrow"],
                        ["featuredHeading", "Featured Heading"],
                        ["aboutEyebrow", "About Eyebrow"],
                        ["aboutHeading", "About Heading"],
                        ["skillsEyebrow", "Skills Eyebrow"],
                        ["skillsHeading", "Skills Heading"],
                        ["educationEyebrow", "Education Eyebrow"],
                        ["educationHeading", "Education Heading"],
                        ["contactEyebrow", "Contact Eyebrow"],
                        ["contactHeading", "Contact Heading"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                          {label}
                        </label>
                        <input
                          value={sectionCopy[key]}
                          onChange={(e) => updateSectionCopy(key, e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                        />
                      </div>
                    ))}
                    <div className="sm:col-span-2">
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Contact Section Description
                      </label>
                      <textarea
                        rows={2}
                        value={sectionCopy.contactDescription}
                        onChange={(e) => updateSectionCopy("contactDescription", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                        Footer Copyright Text
                      </label>
                      <input
                        value={sectionCopy.footerText}
                        onChange={(e) => updateSectionCopy("footerText", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                      />
                    </div>
                  </div>
                )}

                {tab === "Now & Pillars" && (
                  <div className="space-y-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs tabular-nums uppercase text-blue-400">
                          Direction Pillars
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            setContent((c) => ({
                              ...c,
                              directionPillars: [
                                ...c.directionPillars,
                                { id: `p-${Date.now()}`, title: "New Pillar", description: "" },
                              ],
                            }))
                          }
                          className="px-2.5 py-1 rounded-full bg-current/10 text-xs flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                      {content.directionPillars.map((p, idx) => (
                        <div
                          key={p.id}
                          className="rounded-2xl bg-current/5 border border-current/10 p-3 space-y-2"
                        >
                          <div className="flex gap-2">
                            <input
                              value={p.title}
                              onChange={(e) =>
                                setContent((c) => ({
                                  ...c,
                                  directionPillars: c.directionPillars.map((item, i) =>
                                    i === idx ? { ...item, title: e.target.value } : item
                                  ),
                                }))
                              }
                              className="flex-1 px-3 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs font-semibold outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setContent((c) => ({
                                  ...c,
                                  directionPillars: c.directionPillars.filter((_, i) => i !== idx),
                                }))
                              }
                              className="p-1.5 rounded-xl bg-rose-500/15 text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            value={p.description}
                            onChange={(e) =>
                              setContent((c) => ({
                                ...c,
                                directionPillars: c.directionPillars.map((item, i) =>
                                  i === idx ? { ...item, description: e.target.value } : item
                                ),
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs tabular-nums uppercase text-emerald-400">
                          Active Engineering Focus (Now Building)
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            setContent((c) => ({
                              ...c,
                              nowBuilding: [
                                ...c.nowBuilding,
                                { title: "New Focus", detail: "", tag: "Build" },
                              ],
                            }))
                          }
                          className="px-2.5 py-1 rounded-full bg-current/10 text-xs flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                      {content.nowBuilding.map((item, idx) => (
                        <div
                          key={`${item.title}-${idx}`}
                          className="rounded-2xl bg-current/5 border border-current/10 p-3 grid sm:grid-cols-12 gap-2 items-center"
                        >
                          <input
                            value={item.title}
                            onChange={(e) =>
                              setContent((c) => ({
                                ...c,
                                nowBuilding: c.nowBuilding.map((n, i) =>
                                  i === idx ? { ...n, title: e.target.value } : n
                                ),
                              }))
                            }
                            placeholder="Title"
                            className="sm:col-span-4 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                          />
                          <input
                            value={item.detail}
                            onChange={(e) =>
                              setContent((c) => ({
                                ...c,
                                nowBuilding: c.nowBuilding.map((n, i) =>
                                  i === idx ? { ...n, detail: e.target.value } : n
                                ),
                              }))
                            }
                            placeholder="Detail"
                            className="sm:col-span-5 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                          />
                          <input
                            value={item.tag}
                            onChange={(e) =>
                              setContent((c) => ({
                                ...c,
                                nowBuilding: c.nowBuilding.map((n, i) =>
                                  i === idx ? { ...n, tag: e.target.value } : n
                                ),
                              }))
                            }
                            placeholder="Tag"
                            className="sm:col-span-2 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setContent((c) => ({
                                ...c,
                                nowBuilding: c.nowBuilding.filter((_, i) => i !== idx),
                              }))
                            }
                            className="sm:col-span-1 p-1.5 rounded-xl bg-rose-500/15 text-rose-400 justify-self-end"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tab === "How I Build" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] opacity-70">
                        Manage steps shown in the interactive &ldquo;How I build.&rdquo; reveal/hide workflow section.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setContent((c) => ({
                            ...c,
                            buildProcess: [
                              ...(c.buildProcess || []),
                              {
                                id: `bp-${Date.now()}`,
                                step: `0${(c.buildProcess?.length || 0) + 1}.`,
                                title: "New Workflow Step",
                                summary: "Key Principles",
                                description: "Describe this phase of how you engineer solutions.",
                                tags: ["Engineering"],
                              },
                            ],
                          }))
                        }
                        className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 shrink-0 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Step
                      </button>
                    </div>
                    {(content.buildProcess || []).map((bp, idx) => {
                      const updateStep = (patch: Partial<BuildProcessStep>) =>
                        setContent((c) => ({
                          ...c,
                          buildProcess: (c.buildProcess || []).map((item, i) =>
                            i === idx ? { ...item, ...patch } : item
                          ),
                        }));
                      return (
                        <div
                          key={bp.id}
                          className="rounded-2xl bg-current/5 border border-current/10 p-3.5 space-y-2"
                        >
                          <div className="grid sm:grid-cols-12 gap-2 items-center">
                            <input
                              value={bp.step}
                              onChange={(e) => updateStep({ step: e.target.value })}
                              placeholder="01."
                              className="sm:col-span-2 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs tabular-nums outline-none"
                            />
                            <input
                              value={bp.title}
                              onChange={(e) => updateStep({ title: e.target.value })}
                              placeholder="Step Title"
                              className="sm:col-span-5 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs font-semibold outline-none"
                            />
                            <input
                              value={bp.summary || ""}
                              onChange={(e) => updateStep({ summary: e.target.value })}
                              placeholder="Collapsed Subtitle"
                              className="sm:col-span-4 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setContent((c) => ({
                                  ...c,
                                  buildProcess: (c.buildProcess || []).filter((_, i) => i !== idx),
                                }))
                              }
                              className="sm:col-span-1 p-1.5 rounded-xl bg-rose-500/15 text-rose-400 justify-self-end"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={bp.description}
                            onChange={(e) => updateStep({ description: e.target.value })}
                            placeholder="Detailed explanation revealed on expand"
                            className="w-full px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                          />
                          <input
                            value={(bp.tags || []).join(", ")}
                            onChange={(e) =>
                              updateStep({
                                tags: e.target.value
                                  .split(",")
                                  .map((t) => t.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="Tags (comma-separated)"
                            className="w-full px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-[11px] tabular-nums outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {tab === "Education" && (
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setContent((c) => ({
                            ...c,
                            education: [
                              ...c.education,
                              {
                                id: `edu-${Date.now()}`,
                                period: "2026",
                                institution: "Institution Name",
                                degree: "Degree / Program",
                                details: [""],
                              },
                            ],
                          }))
                        }
                        className="px-3 py-1.5 rounded-full bg-current/10 text-xs font-medium flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Education
                      </button>
                    </div>
                    {content.education.map((edu, idx) => (
                      <div
                        key={edu.id}
                        className="rounded-2xl bg-current/5 border border-current/10 p-3.5 space-y-2"
                      >
                        <div className="grid sm:grid-cols-12 gap-2">
                          <input
                            value={edu.period}
                            onChange={(e) =>
                              setContent((c) => ({
                                ...c,
                                education: c.education.map((item, i) =>
                                  i === idx ? { ...item, period: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Period"
                            className="sm:col-span-3 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                          />
                          <input
                            value={edu.institution}
                            onChange={(e) =>
                              setContent((c) => ({
                                ...c,
                                education: c.education.map((item, i) =>
                                  i === idx ? { ...item, institution: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Institution"
                            className="sm:col-span-8 px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs font-semibold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setContent((c) => ({
                                ...c,
                                education: c.education.filter((_, i) => i !== idx),
                              }))
                            }
                            className="sm:col-span-1 p-1.5 rounded-xl bg-rose-500/15 text-rose-400 justify-self-end"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          value={edu.degree}
                          onChange={(e) =>
                            setContent((c) => ({
                              ...c,
                              education: c.education.map((item, i) =>
                                i === idx ? { ...item, degree: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="Degree"
                          className="w-full px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                        />
                        <textarea
                          rows={2}
                          value={edu.details.join("\n")}
                          onChange={(e) =>
                            setContent((c) => ({
                              ...c,
                              education: c.education.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      details: e.target.value
                                        .split("\n")
                                        .map((l) => l.trim())
                                        .filter(Boolean),
                                    }
                                  : item
                              ),
                            }))
                          }
                          placeholder="Details (one per line)"
                          className="w-full px-2.5 py-1.5 rounded-xl bg-current/10 border border-current/15 text-xs outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {tab === "Skills" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] opacity-70">
                        Owner-only editor for skill symbols, custom logo URLs, and mastery percentage bars.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setContent((c) => ({
                            ...c,
                            skills: [
                              {
                                id: `sk-${Date.now()}`,
                                name: "New Skill",
                                category: "AI & Data",
                                level: "Applied",
                                proficiency: 85,
                                iconKey: "auto",
                              },
                              ...c.skills,
                            ],
                          }))
                        }
                        className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 shrink-0 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Skill
                      </button>
                    </div>
                    {content.skills.map((skill, idx) => {
                      const pct = getSkillProficiency(skill);
                      const updateSkill = (patch: Partial<SkillItem>) =>
                        setContent((c) => ({
                          ...c,
                          skills: c.skills.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
                        }));
                      return (
                        <div
                          key={skill.id}
                          className="rounded-2xl bg-current/5 border border-current/10 p-3 space-y-2.5"
                        >
                          <div className="grid sm:grid-cols-12 gap-2 items-center">
                            <div className="sm:col-span-5 flex items-center gap-2">
                              <SkillIconBadge skill={skill} size="sm" />
                              <input
                                value={skill.name}
                                onChange={(e) => updateSkill({ name: e.target.value })}
                                placeholder="Skill Name"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-current/10 border border-current/15 text-xs font-semibold outline-none"
                              />
                            </div>
                            <select
                              value={skill.category}
                              onChange={(e) =>
                                updateSkill({
                                  category: e.target.value as SkillItem["category"],
                                })
                              }
                              className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-current/10 border border-current/15 text-xs outline-none"
                            >
                              {["AI & Data", "DSA & Core", "Full-Stack", "Security & DevOps"].map(
                                (cat) => (
                                  <option key={cat} value={cat} className="text-black">
                                    {cat}
                                  </option>
                                )
                              )}
                            </select>
                            <input
                              value={skill.level}
                              onChange={(e) => updateSkill({ level: e.target.value })}
                              placeholder="Credential / Tag"
                              className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-current/10 border border-current/15 text-xs outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setContent((c) => ({
                                  ...c,
                                  skills: c.skills.filter((_, i) => i !== idx),
                                }))
                              }
                              className="sm:col-span-1 p-1.5 rounded-lg bg-rose-500/15 text-rose-400 justify-self-end"
                              title="Remove Skill"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid sm:grid-cols-12 gap-2 items-center">
                            <select
                              value={skill.iconKey || "auto"}
                              onChange={(e) => updateSkill({ iconKey: e.target.value })}
                              className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-current/10 border border-current/15 text-[11px] outline-none"
                              aria-label="Skill symbol preset"
                            >
                              {SKILL_ICON_OPTIONS.map((opt) => (
                                <option key={opt.key} value={opt.key} className="text-black">
                                  Symbol: {opt.label}
                                </option>
                              ))}
                            </select>
                            <input
                              value={skill.iconUrl || ""}
                              onChange={(e) => updateSkill({ iconUrl: e.target.value })}
                              placeholder="Optional custom icon/image URL (https://...)"
                              className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-current/10 border border-current/15 text-[11px] outline-none"
                            />
                            <div className="sm:col-span-4 flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={pct}
                                onChange={(e) =>
                                  updateSkill({ proficiency: Number(e.target.value) })
                                }
                                className="flex-1 accent-blue-500 cursor-pointer"
                                aria-label="Skill proficiency percentage"
                              />
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={pct}
                                onChange={(e) =>
                                  updateSkill({
                                    proficiency: Math.max(
                                      0,
                                      Math.min(100, Number(e.target.value) || 0)
                                    ),
                                  })
                                }
                                className="w-14 px-2 py-1 rounded-lg bg-current/10 border border-current/15 text-xs tabular-nums text-center outline-none"
                              />
                              <span className="text-[11px] tabular-nums opacity-70">%</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {tab === "Contact & Links" && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {(
                      [
                        ["email", "Email"],
                        ["phone", "Phone"],
                        ["whatsapp", "WhatsApp URL"],
                        ["resumeUrl", "Resume PDF URL"],
                        ["githubUsername", "GitHub Username"],
                        ["githubUrl", "GitHub URL"],
                        ["leetcodeUsername", "LeetCode Username"],
                        ["leetcodeUrl", "LeetCode URL"],
                        ["linkedinUrl", "LinkedIn URL"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key} className={key === "linkedinUrl" ? "sm:col-span-2" : ""}>
                        <label className="text-[11px] tabular-nums opacity-70 block mb-1">
                          {label}
                        </label>
                        <input
                          value={content.contact[key]}
                          onChange={(e) =>
                            setContent((c) => ({
                              ...c,
                              contact: { ...c.contact, [key]: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-current/10 border border-current/15 text-sm outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {tab === "Insights" && <Insights />}
                {tab === "Inbox" && (
                  <div className="space-y-3">
                    <p className="text-[11px] opacity-70">
                      Visitor messages delivered through your Direct Message form (stored privately in Supabase).
                    </p>
                    {loadingInbox ? (
                      <p className="text-xs opacity-65 py-4 text-center">Loading messages...</p>
                    ) : inboxMessages.length === 0 ? (
                      <p className="text-xs opacity-65 py-6 text-center rounded-2xl bg-current/5 border border-current/10">
                        No messages received yet.
                      </p>
                    ) : (
                      inboxMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className="rounded-2xl bg-current/5 border border-current/10 p-3.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold">
                                {msg.name}{" "}
                                <span className="tabular-nums font-normal opacity-75">
                                  ({msg.email})
                                </span>
                              </p>
                              <p className="text-[10px] tabular-nums opacity-60">
                                {new Date(msg.receivedAt).toLocaleString()}
                                {msg.subject ? ` · ${msg.subject}` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <a
                                href={`mailto:${msg.email}?subject=${encodeURIComponent(
                                  `Re: ${msg.subject || "Portfolio Contact"}`
                                )}`}
                                className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-medium flex items-center gap-1"
                              >
                                <Mail className="w-3 h-3" /> Reply
                              </a>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch(
                                    `/api/contact?id=${encodeURIComponent(msg.id)}`,
                                    { method: "DELETE" }
                                  );
                                  if (res.ok) {
                                    setInboxMessages((prev) =>
                                      prev.filter((item) => item.id !== msg.id)
                                    );
                                    notify("Message deleted", "info");
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400"
                                title="Delete message"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="text-xs opacity-85 leading-relaxed whitespace-pre-wrap">
                            {msg.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-current/10 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    setStudioOpen(false);
                    await logoutOwner();
                  }}
                  className="px-4 py-2 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 text-xs font-semibold"
                >
                  Exit & Lock Studio
                </button>
                <button
                  type="submit"
                  style={tab === "Insights" ? { display: "none" } : undefined}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  {saving ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                  {saving ? "Saving..." : "Save All Changes"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
