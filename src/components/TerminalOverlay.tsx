"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Terminal, X } from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";

export function TerminalOverlay() {
  const {
    terminalOpen,
    setTerminalOpen,
    content,
    leetcode,
    projects,
    certifications,
    toggleTheme,
  } = usePortfolio();

  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([
    "nirmalya@kiit:~$ welcome — type 'help' to inspect commands",
  ]);

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    const out: string[] = [`$ ${raw}`];
    if (cmd === "help") {
      out.push(
        "Available: whoami, leetcode, projects, achievements, skills, theme, clear, exit"
      );
    } else if (cmd === "whoami") {
      out.push(`${content.fullName} — ${content.eyebrow}`, content.headline);
    } else if (cmd === "leetcode") {
      out.push(
        `Handle: ${leetcode.username} | ${leetcode.badgeName} (${leetcode.contestRating}, Top ${leetcode.topPercentage}%)`,
        `Solved: ${leetcode.totalSolved}/${leetcode.totalQuestions} (${leetcode.easySolved}E / ${leetcode.mediumSolved}M / ${leetcode.hardSolved}H)`
      );
    } else if (cmd === "projects") {
      out.push(
        `Total repositories/builds: ${projects.length}`,
        ...projects.slice(0, 5).map((p) => `  • ${p.title} [${p.category}]`)
      );
    } else if (cmd === "achievements") {
      out.push(
        `Certifications & Achievements (${certifications.length}):`,
        ...certifications.slice(0, 4).map((c) => `  • ${c.title} (${c.issuer})`)
      );
    } else if (cmd === "skills") {
      out.push(content.skills.map((s) => s.name).join(" · "));
    } else if (cmd === "theme") {
      toggleTheme();
      out.push("Toggled Dark/Light Liquid Glass theme.");
    } else if (cmd === "clear") {
      setHistory([]);
      setInput("");
      return;
    } else if (cmd === "exit") {
      setTerminalOpen(false);
      setInput("");
      return;
    } else {
      out.push(`Command not found: ${cmd}. Try 'help'.`);
    }

    setHistory((prev) => [...prev, ...out]);
    setInput("");
  };

  return (
    <AnimatePresence>
      {terminalOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          className="fixed bottom-6 left-4 sm:left-6 z-[85] w-[min(92vw,520px)] liquid-glass-strong rounded-3xl overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-current/10">
            <span className="flex items-center gap-2 text-xs tabular-nums opacity-80">
              <Terminal className="w-3.5 h-3.5 text-blue-400" />
              nirmalya@portfolio ~ zsh
            </span>
            <button
              type="button"
              onClick={() => setTerminalOpen(false)}
              className="p-1 rounded-full hover:bg-white/10"
              aria-label="Close terminal"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 h-56 overflow-y-auto tabular-nums text-xs space-y-1.5">
            {history.map((line, i) => (
              <div key={i} className={line.startsWith("$") ? "text-blue-400" : "opacity-85"}>
                {line}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(input);
            }}
            className="flex items-center gap-2 px-4 py-2.5 border-t border-current/10 tabular-nums text-xs"
          >
            <span className="text-emerald-400">$</span>
            <input
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="help | leetcode | projects | theme"
              className="w-full bg-transparent outline-none"
            />
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
