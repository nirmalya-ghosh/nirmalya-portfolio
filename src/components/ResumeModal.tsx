"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, ExternalLink, X } from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";

import { useEffect, useState } from "react";

export function ResumeModal() {
  const { resumeModalOpen, setResumeModalOpen, content } = usePortfolio();

  const [modified,setModified]=useState("");
  useEffect(()=>{
    if(!resumeModalOpen)return;
    const abort=new AbortController();
    fetch("/resume/download",{method:"HEAD",signal:abort.signal}).then(res=>{
      const date=res.headers.get("last-modified");
      setModified(date?new Date(date).toLocaleDateString("en-GB",{dateStyle:"medium"}):"");
    }).catch(()=>{});
    return ()=>abort.abort();
  },[resumeModalOpen,content.contact.resumeUrl]);
  return (
    <AnimatePresence>
      {resumeModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setResumeModalOpen(false)}
          className="fixed inset-0 z-[92] bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong rounded-3xl w-full max-w-4xl h-[82vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-current/10 flex flex-wrap gap-2 items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{content.fullName} — Resume</h3>
                <p className="text-[11px] opacity-65">B.Tech CSE (&apos;29) · KIIT Bhubaneswar{modified && " · PDF updated "+modified}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  data-resume-download="true"
                  href="/resume/download"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-full bg-blue-600 text-white text-xs font-medium flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </a>
                <a
                  href={content.contact.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-full hover:bg-white/10"
                  title="Open in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setResumeModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/10"
                  aria-label="Close resume preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={content.contact.resumeUrl}
              title="Resume PDF Preview"
              className="w-full flex-1 bg-white/5"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
