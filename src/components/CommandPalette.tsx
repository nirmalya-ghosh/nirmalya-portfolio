"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Copy,
  FileText,
  FolderGit2,
  Home,
  Lock,
  Moon,
  Search,
  Sparkles,
  Sun,
  Terminal,
} from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";

export function CommandPalette() {
  const router = useRouter();
  const {
    commandOpen,
    setCommandOpen,
    theme,
    toggleTheme,
    content,
    notify,
    setTerminalOpen,
    setAuthModalOpen,
    setAssistantOpen,
    setResumeModalOpen,
  } = usePortfolio();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const actions = useMemo(
    () => [
      {
        id: "home",
        label: "Go to Overview",
        hint: "Home",
        icon: Home,
        run: () => router.push("/"),
      },
      {
        id: "projects",
        label: "Explore All GitHub Projects",
        hint: "/projects",
        icon: FolderGit2,
        run: () => router.push("/projects"),
      },
      {
        id: "achievements",
        label: "View LinkedIn Certifications & Achievements",
        hint: "/achievements",
        icon: Award,
        run: () => router.push("/achievements"),
      },
      {
        id: "research",
        label: "Research & Engineering Notes",
        hint: "/research",
        icon: FileText,
        run: () => router.push("/research"),
      },
      {
        id: "theme",
        label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Liquid Glass`,
        hint: "Theme",
        icon: theme === "dark" ? Sun : Moon,
        run: () => toggleTheme(),
      },
      {
        id: "resume",
        label: "Preview Resume PDF",
        hint: "Modal",
        icon: FileText,
        run: () => setResumeModalOpen(true),
      },
      {
        id: "ai",
        label: "Open Nirmalya AI Recruiter Assistant",
        hint: "AI Chat",
        icon: Sparkles,
        run: () => setAssistantOpen(true),
      },
      {
        id: "terminal",
        label: "Toggle Developer Terminal",
        hint: "Ctrl + `",
        icon: Terminal,
        run: () => setTerminalOpen((v) => !v),
      },
      {
        id: "copy-email",
        label: `Copy Email (${content.contact.email})`,
        hint: "Clipboard",
        icon: Copy,
        run: () => {
          navigator.clipboard?.writeText(content.contact.email);
          notify("Email copied to clipboard", "success");
        },
      },
      {
        id: "owner",
        label: "Developer Sign-In / Passkey",
        hint: "Owner",
        icon: Lock,
        run: () => setAuthModalOpen(true),
      },
    ],
    [
      router,
      theme,
      toggleTheme,
      content.contact.email,
      notify,
      setTerminalOpen,
      setAuthModalOpen,
      setAssistantOpen,
      setResumeModalOpen,
    ]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    const frame=requestAnimationFrame(()=>setSelectedIndex(0));
    return ()=>cancelAnimationFrame(frame);
  }, [query, commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % Math.max(1, filtered.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + filtered.length) % Math.max(1, filtered.length));
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].run();
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, filtered, selectedIndex, setCommandOpen]);

  return (
    <AnimatePresence>
      {commandOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setCommandOpen(false)}
          className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-current/10">
              <Search className="w-4 h-4 opacity-60" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search..."
                className="w-full bg-transparent outline-none text-sm"
              />
              <kbd className="text-[10px] tabular-nums px-2 py-0.5 rounded bg-white/10 opacity-70">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.run();
                      setCommandOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-sm transition ${
                      active ? "bg-blue-600 text-white" : "hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[11px] tabular-nums opacity-70">{item.hint}</span>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="text-center py-6 text-xs opacity-60">No matching commands.</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
