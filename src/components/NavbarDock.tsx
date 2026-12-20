"use client";

import React from "react";
import { flushSync } from "react-dom";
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
  const [section,setSection]=React.useState("");
  React.useEffect(()=>{
    if(pathname!=="/")return;
    const anchors=Array.from(document.querySelectorAll<HTMLElement>("main section[id]"));
    let positions: number[] = [];
    let previous = "";
    const update = () => {
      const marker = window.scrollY + innerHeight * .34;
      let index = positions.length - 1;
      while (index >= 0 && positions[index] >= marker) index--;
      const next = anchors[index]?.id ?? "";
      if (previous !== next) {
        previous = next;
        setSection(next);
      }
    };
    const measure = () => {
      positions = anchors.map(el => el.getBoundingClientRect().top + window.scrollY);
      update();
    };
    const observer = new ResizeObserver(measure);
    anchors.forEach(el => observer.observe(el));
    observer.observe(document.body);
    window.addEventListener("scroll", update, {passive:true});
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  },[pathname]);
  const activeRoute=pathname!=="/"?pathname:section==="projects"?"/projects":
    ["awards","certifications"].includes(section)?"/achievements":"/";
  const {
    content,
    theme,
    toggleTheme,
    reducedMotion,
    auth,
    editMode,
    setEditMode,
    logoutOwner,
    setAuthModalOpen,
    setCommandOpen,
    setTerminalOpen,
    setAssistantOpen,
  } = usePortfolio();

  function changeTheme(event: React.MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    if (!document.startViewTransition || reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      toggleTheme();
      return;
    }
    if (root.classList.contains("theme-transition")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--theme-origin", `${x}px ${y}px`);
    root.style.setProperty("--theme-radius", `${Math.ceil(radius)}px`);
    root.classList.add("theme-transition");
    const transition = document.startViewTransition(() => flushSync(toggleTheme));
    const cleanup = () => {
      root.classList.remove("theme-transition");
      root.style.removeProperty("--theme-origin");
      root.style.removeProperty("--theme-radius");
    };
    transition.finished.then(cleanup, cleanup);
  }

  return (
    <>
      {/* TOP DYNAMIC DOCK (Full on Tablet/Desktop, Compact Utility Bar on Mobile) */}
      <header className="portfolio-header fixed left-0 right-0 z-50 flex justify-center pointer-events-none">
        <nav
          aria-label="Primary Dynamic Dock"
          className="relative overflow-hidden pointer-events-auto liquid-glass-dock nav-glass rounded-full px-2.5 py-1.5 flex items-center justify-between md:justify-center gap-1 sm:gap-1.5 w-full md:w-auto max-w-full"
        >
          <Link
            href="/"
            className="personal-mark shrink-0 px-1.5 py-2 sm:px-3"
          >
            {content.brandMark === "NG" ? "© nirmalya" : content.brandMark}
          </Link>

          <Link href="/recruiter" className="shrink-0 text-xs font-semibold px-2 py-2 hidden xl:block">Recruiter view ↗</Link>
          {/* Desktop & Tablet Route Links */}
          <div className="hidden md:flex items-center gap-1 mx-1">
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname===item.href?"page":undefined}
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

          <div className="h-5 w-px bg-current opacity-15 mx-0.5 hidden md:block" />

          <div className="flex items-center gap-1">
            {/* Command Palette Trigger (Desktop/Tablet) */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Command Palette (Ctrl/Cmd + K)"
              className="hidden md:flex px-2.5 py-1.5 rounded-full text-xs tabular-nums opacity-80 hover:opacity-100 hover:bg-white/10 transition items-center gap-1 shrink-0"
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
              className="min-h-10 md:min-h-0 px-2.5 py-1.5 rounded-full text-xs font-semibold liquid-glass-blue transition flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>

            {/* Dark / Light Liquid Glass Theme Toggle */}
            <button
              type="button"
              onClick={changeTheme}
              title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Liquid Glass`}
              className="size-10 md:size-auto flex items-center justify-center p-2 rounded-full bg-current/5 hover:bg-current/10 transition shrink-0"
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
                className={`min-h-10 md:min-h-0 px-2.5 py-1.5 rounded-full text-xs font-medium transition flex items-center gap-1.5 shrink-0 ${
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
                className="size-10 md:size-auto flex items-center justify-center p-2 rounded-full opacity-75 hover:opacity-100 hover:bg-white/10 transition shrink-0"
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

      {/* MOBILE FLOATING BOTTOM TAB BAR (< 768px) */}
      <nav
        aria-label="Mobile Navigation"
        className="portfolio-mobile-dock md:hidden fixed z-50 liquid-glass-dock nav-glass rounded-full px-1.5 py-1 grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-stretch gap-0.5 shadow-2xl overflow-hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeRoute === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname===item.href ? "page" : undefined}
              className={`relative min-w-0 min-h-11 px-1 py-1 rounded-full text-[10px] min-[390px]:text-[11px] font-semibold flex flex-col min-[390px]:flex-row items-center justify-center gap-0.5 min-[390px]:gap-1 transition ${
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
          className="w-11 min-h-11 rounded-full opacity-80 flex items-center justify-center"
          aria-label="Quick Menu"
        >
          <Command className="w-3.5 h-3.5" />
        </button>
      </nav>
    </>
  );
}
