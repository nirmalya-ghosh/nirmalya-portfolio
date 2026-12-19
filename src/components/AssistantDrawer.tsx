"use client";

import type { EvidenceLink } from "@/lib/showcase";
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, Sparkles, X } from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  sources?: EvidenceLink[];
}

const QUICK_PROMPTS = ["Profile summary", "Best projects", "Cybersecurity experience", "StructureX contribution", "Achievements", "Download resume", "Contact"];

export function AssistantDrawer() {
  const { assistantOpen, setAssistantOpen } = usePortfolio();
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: "Ask about Nirmalya’s work, contributions, or research. I’ll link to the relevant evidence when available.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const ask = async (prompt: string) => {
    const q = prompt.trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.answer || data.error || "I couldn't retrieve that right now.", sources: Array.isArray(data.sources) ? data.sources : [] },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Connection error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {assistantOpen && (
        <motion.aside
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6 left-3 right-3 md:left-auto md:right-6 z-[92] md:w-[min(92vw,410px)] h-[min(74dvh,520px)] liquid-glass-strong rounded-3xl flex flex-col overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-current/10 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-blue-500/20 text-blue-400">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold leading-tight">Nirmalya AI</h3>
                <p className="text-[11px] opacity-65">Recruiter & Technical Assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAssistantOpen(false)}
              className="p-1.5 rounded-full hover:bg-white/10"
              aria-label="Close AI assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Spacious Scrollable Messages Area */}
          <div aria-live="polite" className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 break-words">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-current/10 border border-current/15"
                  }`}
                >
                  {m.text}
                  {m.sources && m.sources.length > 0 && (
                    <ul className="mt-2 space-y-1 border-t border-current/15 pt-2">
                      {m.sources.map((source) => <li key={source.href}><a onClick={()=>setAssistantOpen(false)} href={source.href} className="font-semibold underline underline-offset-4">{source.label}</a></li>)}
                    </ul>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs opacity-60 tabular-nums px-2">Thinking...</div>
            )}
          </div>

          {/* Quick Chips */}
          <div className="px-3 py-2 border-t border-current/10 flex gap-1.5 overflow-x-auto shrink-0">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => ask(chip)}
                className="px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap bg-current/10 border border-current/15 hover:bg-blue-500/20 transition"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="p-3 border-t border-current/10 flex items-center gap-2 shrink-0"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about projects, LeetCode, or hiring fit..."
              className="flex-1 px-3.5 py-2 rounded-2xl bg-current/10 border border-current/15 text-xs outline-none focus:ring-2 focus:ring-blue-500/50"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white transition shrink-0"
              aria-label="Send question"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
