"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  Command,
  FolderGit2,
  Home,
  Lock,
  Moon,
  Pencil,
  Sparkles,
  Sun,
  Terminal,
  Unlock,
} from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/achievements", label: "Achievements", icon: Award },
];

export function NavbarDock() {
  const pathname = usePathname();
  const {
    content,
    theme,
    toggleTheme,
    auth,
    editMode,
    setEditMode,
    logoutOwner,
    setAuthModalOpen,
    setCommandOpen,
    setTerminalOpen,
    setAssistantOpen,
  } = usePortfolio();

  return (
    <>
      {/* TOP DYNAMIC DOCK (Full on Tablet/Desktop, Compact Utility Bar on Mobile) */}
      <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-3 sm:px-4 flex justify-center pointer-events-none">
        <nav
          aria-label="Primary Dynamic Dock"
          className="relative overflow-hidden pointer-events-auto liquid-glass-dock rounded-full px-2.5 py-1.5 flex items-center justify-between sm:justify-center gap-1 sm:gap-1.5 w-full sm:w-auto max-w-full"
        >
          <Link
            href="/"
            className="px-3 py-1.5 rounded-full font-bold text-sm tracking-tight liquid-active-droplet shrink-0"
          >
            {content.brandMark}
          </Link>

          {/* Desktop & Tablet Route Links */}
          <div className="hidden sm:flex items-center gap-1 mx-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-colors flex items-center gap-1.5 shrink-0 ${
                    active ? "opacity-100" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dock-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full liquid-active-droplet z-0"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="h-5 w-px bg-current opacity-15 mx-0.5 hidden sm:block" />

          <div className="flex items-center gap-1">
            {/* Command Palette Trigger (Desktop/Tablet) */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Command Palette (Ctrl/Cmd + K)"
              className="hidden sm:flex px-2.5 py-1.5 rounded-full text-xs tabular-nums opacity-80 hover:opacity-100 hover:bg-white/10 transition items-center gap-1 shrink-0"
            >
              <Command className="w-3.5 h-3.5" />
              <span className="hidden md:inline">K</span>
            </button>

            {/* Terminal Trigger (Desktop/Tablet) */}
            <button
              type="button"
              onClick={() => setTerminalOpen((v) => !v)}
              title="Interactive Terminal (Ctrl + `)"
              className="hidden md:inline-flex p-2 rounded-full opacity-80 hover:opacity-100 hover:bg-white/10 transition shrink-0"
              aria-label="Toggle Terminal"
            >
              <Terminal className="w-3.5 h-3.5" />
            </button>

            {/* Nirmalya AI Trigger */}
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              title="Ask Nirmalya AI"
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold liquid-glass-blue transition flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>

            {/* Dark / Light Liquid Glass Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Liquid Glass`}
              className="p-2 rounded-full bg-current/5 hover:bg-current/10 transition shrink-0"
              aria-label="Toggle dark or light theme"
            >
              {theme === "dark" ? (
                <Sun className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-700" />
              )}
            </button>

            {/* Owner Access / Edit Mode Button */}
            {auth.authenticated ? (
              <button
                type="button"
                onClick={() => {
                  if (editMode) {
                    void logoutOwner();
                  } else {
                    setEditMode(true);
                  }
                }}
                title={editMode ? "Exit & Lock Edit Mode" : "Enable Owner Edit Mode"}
                className={`px-2.5 py-1.5 rounded-full text-xs font-medium transition flex items-center gap-1.5 shrink-0 ${
                  editMode
                    ? "bg-emerald-500 text-white shadow-md"
                    : "bg-emerald-500/15 text-emerald-400 border border-emerald-400/30"
                }`}
              >
                <Pencil className="w-3 h-3" />
                <span>{editMode ? "Exit Edit" : "Owner"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                title="Developer Sign-In"
                className="p-2 rounded-full opacity-75 hover:opacity-100 hover:bg-white/10 transition shrink-0"
                aria-label="Developer Sign-In"
              >
                {auth.authenticated ? (
                  <Unlock className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </nav>
      </header>

      {/* MOBILE FLOATING BOTTOM TAB BAR (< 640px) */}
      <nav
        aria-label="Mobile Navigation"
        className="sm:hidden fixed bottom-3 left-3 right-3 z-50 liquid-glass-dock liquid-glass-dock-mobile rounded-full px-1.5 py-1 flex items-center justify-between gap-0.5 shadow-2xl overflow-hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative px-2.5 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition ${
                active ? "opacity-100" : "opacity-75"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-active-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full liquid-active-droplet z-0"
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="px-2.5 py-1.5 rounded-full text-[11px] opacity-80 flex items-center justify-center shrink-0"
          aria-label="Quick Menu"
        >
          <Command className="w-3.5 h-3.5" />
        </button>
      </nav>
    </>
  );
}
