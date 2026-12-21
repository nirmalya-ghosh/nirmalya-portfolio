"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import {
  CertificationAchievement,
  LeetCodeStats,
  ProjectItem,
  SiteContent,
  ThemeMode,
} from "@/types/portfolio";
import { DEFAULT_PORTFOLIO_STORE, FALLBACK_LEETCODE_STATS } from "@/lib/default-data";
import type { GitHubStats } from "@/lib/github-stats";

interface AuthState {
  authenticated: boolean;
  pendingStep: "enroll" | "verify" | null;
  email: string | null;
  method: string | null;
  googleConfigured: boolean;
  eligibility?:string;
  ownerDeviceExcluded?: boolean;
}

interface ToastMessage {
  id: number;
  text: string;
  tone?: "info" | "success" | "error";
}

interface PortfolioContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  deviceType: "mobile" | "tablet" | "desktop";
  isTouchDevice: boolean;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  content: SiteContent;
  setContent: React.Dispatch<React.SetStateAction<SiteContent>>;
  projects: ProjectItem[];
  setProjects: React.Dispatch<React.SetStateAction<ProjectItem[]>>;
  certifications: CertificationAchievement[];
  setCertifications: React.Dispatch<React.SetStateAction<CertificationAchievement[]>>;
  leetcode: LeetCodeStats;
  setLeetcode: React.Dispatch<React.SetStateAction<LeetCodeStats>>;
  githubStats: GitHubStats | null;
  setGithubStats: React.Dispatch<React.SetStateAction<GitHubStats | null>>;
  auth: AuthState;
  editMode: boolean;
  setEditMode: React.Dispatch<React.SetStateAction<boolean>>;
  refreshAll: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  logoutOwner: () => Promise<void>;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
  terminalOpen: boolean;
  setTerminalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  authModalOpen: boolean;
  setAuthModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  assistantOpen: boolean;
  setAssistantOpen: React.Dispatch<React.SetStateAction<boolean>>;
  resumeModalOpen: boolean;
  setResumeModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notify: (text: string, tone?: "info" | "success" | "error") => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [deviceType, setDeviceType] = useState<"mobile" | "tablet" | "desktop">("desktop");
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [content, setContent] = useState<SiteContent>(DEFAULT_PORTFOLIO_STORE.content);
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PORTFOLIO_STORE.customProjects);
  const [certifications, setCertifications] = useState<CertificationAchievement[]>(
    DEFAULT_PORTFOLIO_STORE.certifications
  );
  const [leetcode, setLeetcode] = useState<LeetCodeStats>(FALLBACK_LEETCODE_STATS);
  const [githubStats, setGithubStats] = useState<GitHubStats | null>(null);
  const [auth, setAuth] = useState<AuthState>({
    authenticated: false,
    pendingStep: null,
    email: null,
    method: null,
    googleConfigured: false,
    ownerDeviceExcluded: true,
  });
  const [editMode, setEditMode] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: "info" | "success" | "error" = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    document.documentElement.setAttribute("data-theme", mode);
    try {
      const consentRaw = localStorage.getItem("ng_cookie_consent");
      const prefsAllowed = consentRaw
        ? JSON.parse(consentRaw)?.preferences !== false
        : !document.cookie.includes("ng_cookie_consent=essential");
      if (prefsAllowed) {
        localStorage.setItem("ng-theme-v2", mode);
      } else {
        localStorage.removeItem("ng-theme-v2");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const activeSwitch = React.useRef<ViewTransition | null>(null);
  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    const apply = () => setTheme(root.dataset.theme === "dark" ? "light" : "dark");
    if (!document.startViewTransition || reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }

    // All entry points share one snapshot pair. Only the latest switch may
    // restore component transitions if a second toggle interrupts the first.
    root.classList.add("theme-transition");
    const transition = document.startViewTransition(() => flushSync(apply));
    activeSwitch.current = transition;
    const cleanup = () => {
      if (activeSwitch.current !== transition) return;
      activeSwitch.current = null;
      root.classList.remove("theme-transition");
    };
    transition.finished.then(cleanup, cleanup);
  }, [reducedMotion, setTheme]);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const authEpoch=React.useRef(0)
  const refreshAuth = useCallback(async () => {
    const epoch=++authEpoch.current
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as AuthState;
        if(epoch!==authEpoch.current)return
        setAuth(data);
        if (!data.authenticated) {
          setEditMode(false);
        } else {
          try {
          const raw=localStorage.getItem("ng_visit_v1")
          if(raw){
           const {visitor,session,last}=JSON.parse(raw)
           if(visitor&&session&&Date.now()-last<600000 && last<=Date.now()){
            for(const ms of [0,1000,4000]){
             if(ms)await new Promise(r=>setTimeout(r,ms))
             const result=await fetch("/api/auth/owner-devices",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorId:visitor,session})}).then(r=>r.ok?r.json():null).catch(()=>null)
             if(result?.ok){if(localStorage.getItem("ng_visit_v1")===raw)localStorage.removeItem("ng_visit_v1");break}
            }
           }
          }
          }catch{/* Keep the original identifier for retry. */}
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(()=>{
 const sync=()=>{setAuth(a=>({...a,eligibility:undefined}));void refreshAuth()}
 const storage=(e:StorageEvent)=>{if(!e.key||["ng_auth_change","ng_cookie_consent"].includes(e.key))sync()}
 window.addEventListener("storage",storage)
 window.addEventListener("ng:consent-updated",sync)
 const restore=(e:PageTransitionEvent)=>{if(e.persisted)sync()}
 window.addEventListener("pageshow",restore)
 return ()=>{window.removeEventListener("storage",storage);window.removeEventListener("ng:consent-updated",sync);window.removeEventListener("pageshow",restore)}
 },[refreshAuth])
 useEffect(()=>{if(auth.authenticated||auth.pendingStep){try{localStorage.setItem("ng_auth_change",String(Date.now()))}catch{}}},[auth.authenticated,auth.pendingStep])
  const refreshAll = useCallback(async () => {
    const authRequest = refreshAuth();
    try {
      const res = await fetch("/api/portfolio", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.content) setContent(data.content);
        if (Array.isArray(data.projects)) setProjects(data.projects);
        if (Array.isArray(data.certifications)) setCertifications(data.certifications);
        if (data.leetcode) setLeetcode(data.leetcode);
        if (data.githubStats) setGithubStats(data.githubStats);
      }
    } catch {
      // keep defaults
    }
    await authRequest;
  }, [refreshAuth]);

  const logoutOwner = useCallback(async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    try{localStorage.setItem("ng_auth_change",String(Date.now()))}catch{}
    setEditMode(false);
    await refreshAuth();
    notify("Signed out of Developer Edit Mode", "info");
  }, [refreshAuth, notify]);

  // Initialize theme + reduced motion + data
  useEffect(() => {
    const motionQuery=window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion=()=>setReducedMotion(motionQuery.matches);
    motionQuery.addEventListener("change", updateMotion);
    const updateDevice = () => {
      const w = window.innerWidth;
      setDeviceType(w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop");
      setIsTouchDevice(window.matchMedia("(pointer: coarse)").matches);
    };
    const frame=requestAnimationFrame(()=>{
      try {
        const saved = localStorage.getItem("ng-theme-v2") as ThemeMode | null;
        if (saved === "light" || saved === "dark") {
          setThemeState(saved);
          document.documentElement.setAttribute("data-theme", saved);
        } else {
          setThemeState("light");
          document.documentElement.setAttribute("data-theme", "light");
        }

      } catch {
        document.documentElement.setAttribute("data-theme", "light");
      }
      void refreshAll();
      updateMotion();
      updateDevice();
    });
    window.addEventListener("resize", updateDevice, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", updateDevice); motionQuery.removeEventListener("change",updateMotion); };
  }, [refreshAll]);

  useEffect(() => {
    const frame=requestAnimationFrame(()=>{
      try {
        const params = new URLSearchParams(window.location.search);
        const authError = params.get("authError");
        const passkeyStep = params.get("passkeyStep");
        if (passkeyStep === "enroll") {
          setAuthModalOpen(true);
          notify("Register a passkey to unlock Owner Studio.", "info");
          window.history.replaceState({}, "", window.location.pathname);
        } else if (passkeyStep === "verify") {
          setAuthModalOpen(true);
          notify("Verify your passkey to unlock Owner Studio.", "info");
          window.history.replaceState({}, "", window.location.pathname);
        } else if (authError) {
          const msg =
            authError === "unauthorized_email"
              ? "Access denied: Only nirmalyaghosh2127@gmail.com is authorized."
              : `Google Sign-In failed (${authError}).`;
          notify(msg, "error");
          setAuthModalOpen(true);
          window.history.replaceState({}, "", window.location.pathname);
        }
      } catch {
        // ignore
      }
    });
    return ()=>cancelAnimationFrame(frame);
  }, [notify]);

  // Require fresh Google + Biometric verification whenever leaving/reloading a verified or pending session
  useEffect(() => {
    if (!auth.authenticated && !auth.pendingStep) return;
    const lockOnExit = () => {
      try {
        navigator.sendBeacon("/api/auth/session");
      } catch {
        // ignore
      }
    };
    window.addEventListener("pagehide", lockOnExit);
    return () => window.removeEventListener("pagehide", lockOnExit);
  }, [auth.authenticated, auth.pendingStep]);

  // Global keyboard shortcuts (Cmd/Ctrl+K, Ctrl+`, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      } else if (e.ctrlKey && e.key === "`") {
        e.preventDefault();
        setTerminalOpen((o) => !o);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
        setTerminalOpen(false);
        setAuthModalOpen(false);
        setAssistantOpen(false);
        setResumeModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        deviceType,
        isTouchDevice,
        reducedMotion,
        toggleReducedMotion,
        content,
        setContent,
        projects,
        setProjects,
        certifications,
        setCertifications,
        leetcode,
        setLeetcode,
        githubStats,
        setGithubStats,
        auth,
        editMode,
        setEditMode,
        refreshAll,
        refreshAuth,
        logoutOwner,
        commandOpen,
        setCommandOpen,
        terminalOpen,
        setTerminalOpen,
        authModalOpen,
        setAuthModalOpen,
        assistantOpen,
        setAssistantOpen,
        resumeModalOpen,
        setResumeModalOpen,
        notify,
      }}
    >
      <MotionConfig reducedMotion="user"><div className={reducedMotion ? "reduced-motion" : ""}>{children}</div></MotionConfig>

      {/* Liquid Glass Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-8 left-1/2 -translate-x-1/2 z-[120] flex flex-col items-center gap-2 pointer-events-none w-full max-w-[calc(100%-2rem)] sm:max-w-md px-2"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => {
            const isSuccess = toast.tone === "success";
            const isError = toast.tone === "error";
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="liquid-glass-dock px-3.5 py-2.5 rounded-2xl text-xs font-medium tracking-tight flex items-center gap-2.5 shadow-xl max-w-full"
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                    isError
                      ? theme === "light"
                        ? "bg-rose-500/15 text-rose-600"
                        : "bg-rose-500/20 text-rose-400"
                      : isSuccess
                        ? theme === "light"
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-emerald-500/20 text-emerald-400"
                        : theme === "light"
                          ? "bg-blue-500/15 text-blue-700"
                          : "bg-blue-500/20 text-blue-400"
                  }`}
                >
                  {isError ? (
                    <AlertCircle className="w-3.5 h-3.5" />
                  ) : isSuccess ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Info className="w-3.5 h-3.5" />
                  )}
                </span>
                <span className="leading-snug">{toast.text}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error("usePortfolio must be used inside PortfolioProvider");
  return ctx;
}
