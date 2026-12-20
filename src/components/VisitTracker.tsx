"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { sections, type TechMeta, type VisitEvent } from "@/lib/insights";
import { usePortfolio } from "./PortfolioProvider";

const key = "ng_visit_v1";
const timeout = 30 * 60_000;

type StoredVisit = {
  visitor: string;
  session: string;
  last: number;
  mailed?: boolean;
  source?: string;
  medium?: string;
  campaign?: string;
};

function visibleSection(path: string) {
  if (path !== "/") return path;
  let best = "Other";
  let height = 0;
  for (const name of sections) {
    const rect = document.getElementById(name)?.getBoundingClientRect();
    if (!rect) continue;
    const visible = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
    if (visible > height) {
      height = visible;
      best = name;
    }
  }
  return best;
}

function readStored(): StoredVisit | null {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function detectSource(): { source: string; medium: string; campaign: string } {
  const params = new URLSearchParams(location.search);
  const utmSource = params.get("utm_source")?.trim() || "";
  const utmMedium = params.get("utm_medium")?.trim() || "";
  const utmCampaign = params.get("utm_campaign")?.trim() || "";
  if (utmSource) {
    return { source: utmSource, medium: utmMedium || "campaign", campaign: utmCampaign };
  }
  if (!document.referrer) return { source: "Direct", medium: "direct", campaign: utmCampaign };
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("google.")) return { source: "google", medium: "organic", campaign: utmCampaign };
    if (host.includes("bing.")) return { source: "bing", medium: "organic", campaign: utmCampaign };
    if (host.includes("linkedin.")) return { source: "linkedin", medium: "referral", campaign: utmCampaign };
    if (host.includes("github.")) return { source: "github", medium: "referral", campaign: utmCampaign };
    if (host.includes("leetcode.")) return { source: "leetcode", medium: "referral", campaign: utmCampaign };
    if (host.includes("unstop.")) return { source: "unstop", medium: "referral", campaign: utmCampaign };
    if (host.includes("chatgpt.") || host.includes("openai."))
      return { source: "chatgpt", medium: "ai_referral", campaign: utmCampaign };
    if (host.includes("gemini.google"))
      return { source: "gemini", medium: "ai_referral", campaign: utmCampaign };
    if (host.includes("perplexity."))
      return { source: "perplexity", medium: "ai_referral", campaign: utmCampaign };
    if (host.includes("instagram.")) return { source: "instagram", medium: "social", campaign: utmCampaign };
    if (host.includes("whatsapp.")) return { source: "whatsapp", medium: "social", campaign: utmCampaign };
    if (host.includes("t.me") || host.includes("telegram."))
      return { source: "telegram", medium: "social", campaign: utmCampaign };
    return { source: host, medium: "referral", campaign: utmCampaign };
  } catch {
    return { source: "Direct", medium: "direct", campaign: utmCampaign };
  }
}

function collectTech(): TechMeta {
  const nav = navigator as Navigator & {
    connection?: { effectiveType?: string };
  };
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    tz = "";
  }
  return {
    screen: `${window.screen.width}x${window.screen.height}`,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    orientation: window.innerHeight >= window.innerWidth ? "portrait" : "landscape",
    dpr: Math.min(4, Math.round((window.devicePixelRatio || 1) * 100) / 100),
    colorScheme: window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "yes" : "no",
    touch: navigator.maxTouchPoints > 0 ? "yes" : "no",
    connection: nav.connection?.effectiveType || "",
    cookiesEnabled: navigator.cookieEnabled ? "yes" : "no",
    pwa: isStandalone ? "standalone" : "browser",
    language: navigator.language || "",
    timezone: tz,
  };
}

export function VisitTracker() {
  const path = usePathname();
  const { auth, resumeModalOpen, assistantOpen } = usePortfolio();
  const pathRef = useRef(path);
  const record = useRef<(action: string) => void>(() => {});
  const onRouteChange = useRef<(nextPath: string) => void>(() => {});

  useEffect(() => {
    pathRef.current = path;
    onRouteChange.current(path);
  }, [path]);

  useEffect(() => {
    if (
      auth.authenticated ||
      auth.pendingStep ||
      auth.ownerDeviceExcluded !== false ||
      window.location.hostname !== "nirmalya-portfolio.vercel.app"
    )
      return;
    let current: VisitEvent | undefined;
    let active = Date.now();
    let lastFlush = 0;
    let enabled = false;
    let mailedSession = "";
    let contactOpened = false;
    let techSent = false;
    let sharedPosition: GeolocationCoordinates | undefined;

    function markMailed(sessionId: string) {
      mailedSession = sessionId;
      try {
        const prior = readStored();
        if (prior && prior.session === sessionId) {
          localStorage.setItem(key, JSON.stringify({ ...prior, mailed: true, last: Date.now() }));
        }
      } catch {
        // ignore storage errors
      }
    }

    function send(kind: VisitEvent["kind"], position?: GeolocationCoordinates) {
      if (!current) return;
      const includeTech = !techSent && (kind === "start" || kind === "summary");
      if (includeTech) techSent = true;
      const body = JSON.stringify({
        ...current,
        kind,
        event: crypto.randomUUID(),
        networkDetails: true,
        tech: includeTech ? collectTech() : undefined,
        position: position && {
          latitude: position.latitude,
          longitude: position.longitude,
          accuracy: position.accuracy,
        },
      });
      const post = () =>
        fetch("/api/insights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        });
      post()
        .then(
          (res) => {
            if (res.status >= 500) return post();
          },
          () => post(),
        )
        .catch(() => {});
      current.clicks = [];
      current.times = {};
      lastFlush = Date.now();
    }

    function hasPendingData() {
      return Boolean(current && (Object.keys(current.times).length || current.clicks.length));
    }

    function begin() {
      if (!enabled || document.hidden) return;
      const now = Date.now();
      try {
        const prior = readStored();
        const fresh = !prior || now - prior.last >= timeout;
        const visitor = prior?.visitor || crypto.randomUUID();
        const session = fresh ? crypto.randomUUID() : prior.session;
        const mailed = fresh ? false : Boolean(prior?.mailed);
        const detected = fresh ? detectSource() : {
          source: prior?.source || "Direct",
          medium: prior?.medium || "",
          campaign: prior?.campaign || "",
        };
        localStorage.setItem(
          key,
          JSON.stringify({
            visitor,
            session,
            last: now,
            mailed,
            source: detected.source,
            medium: detected.medium,
            campaign: detected.campaign,
          }),
        );
        if (mailed) mailedSession = session;
        if (current?.session === session) return;
        current = {
          visitor,
          session,
          event: "",
          kind: "page",
          path: pathRef.current,
          source: detected.source,
          medium: detected.medium,
          campaign: detected.campaign,
          times: {},
          clicks: [],
          depth: 0,
        };
        sharedPosition = undefined;
        contactOpened = false;
        techSent = false;
        if (!mailed && mailedSession !== session) mailedSession = "";
        send(fresh ? "start" : "page");
      } catch {
        enabled = false;
      }
    }

    function consent() {
      try {
        const saved = JSON.parse(localStorage.getItem("ng_cookie_consent") || "null");
        enabled = saved?.analytics === true && saved.networkDetails === true;
        if (!enabled) {
          current = undefined;
          sharedPosition = undefined;
          if (!saved?.analytics) localStorage.removeItem(key);
        } else {
          begin();
        }
      } catch {
        enabled = false;
      }
    }

    function shareLocation() {
      if (!enabled || !current || !navigator.geolocation) return;
      const visit = current;
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (enabled && current === visit) {
            sharedPosition = coords;
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    }

    function activity() {
      const now = Date.now();
      if (now - active > 1000) begin();
      active = now;
    }

    // Sends at most one summary email per session; subsequent hides silently persist activity.
    function finalizeVisit() {
      if (!current) return;
      const sessionId = current.session;
      const prior = readStored();
      const alreadyMailed =
        mailedSession === sessionId || (prior?.session === sessionId && prior.mailed === true);
      if (!alreadyMailed) {
        markMailed(sessionId);
        send("summary", sharedPosition);
      } else if (hasPendingData()) {
        send("activity");
      }
    }

    function visibility() {
      if (document.hidden) {
        finalizeVisit();
      } else {
        active = Date.now();
        begin();
      }
    }

    function pageHide() {
      finalizeVisit();
    }

    onRouteChange.current = (nextPath) => {
      if (!enabled) return;
      if (!current) {
        begin();
        return;
      }
      if (current.path === nextPath) return;
      // Flush accumulated times under the previous path before switching.
      if (hasPendingData()) send("activity");
      current.path = nextPath;
      send("page");
    };

    record.current = (action) => {
      if (!enabled) return;
      begin();
      if (current) {
        current.clicks.push(action);
        send("activity");
      }
    };

    function click(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest("a");
      if (!link) return;
      const label = (link.textContent || "").toLowerCase();
      if (link.hasAttribute("download") || link.hasAttribute("data-resume-download"))
        record.current("Download");
      else if (link.protocol === "mailto:") record.current("Email");
      else if (link.protocol === "tel:") record.current("Phone");
      else if (link.hostname !== location.hostname) {
        const domain = link.hostname.replace(/^www\./, "").toLowerCase();
        if (domain.includes("github.com")) record.current("GitHub");
        else if (domain.includes("linkedin.com")) record.current("LinkedIn");
        else if (domain.includes("leetcode.com")) record.current("LeetCode");
        else if (domain.includes("instagram.com")) record.current("Instagram");
        else if (label.includes("demo") || label.includes("live") || link.hasAttribute("data-live-demo"))
          record.current("Live demo");
        else record.current("External link");
      } else if (link.pathname.startsWith("/projects/")) record.current("Case study");
    }

    function onCopy() {
      const text = window.getSelection()?.toString() || "";
      if (text.toLowerCase().includes("nirmalyaghosh2127@gmail.com")) {
        record.current("Copy email");
      }
    }

    function onFocusIn(event: FocusEvent) {
      if (contactOpened) return;
      const target = event.target;
      if (target instanceof Element && target.closest("#contact form")) {
        contactOpened = true;
        record.current("Contact opened");
      }
    }

    function sent() {
      record.current("Contact sent");
    }

    const timer = window.setInterval(() => {
      if (!enabled || document.hidden || !current || Date.now() - active > 60000) return;
      const section = visibleSection(pathRef.current);
      current.times[section] = (current.times[section] || 0) + 1;
      current.depth = Math.max(
        current.depth,
        Math.min(
          100,
          Math.round((100 * (scrollY + innerHeight)) / document.documentElement.scrollHeight),
        ),
      );
      if (Date.now() - lastFlush >= 30000) {
        send("activity");
        begin();
      }
    }, 1000);

    function sync(event: StorageEvent) {
      if (event.key === "ng_cookie_consent" || !event.key) consent();
    }

    const inputs = ["scroll", "pointerdown", "keydown", "pointermove"];
    inputs.forEach((type) => window.addEventListener(type, activity, { passive: true }));
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pageHide);
    document.addEventListener("click", click, true);
    document.addEventListener("copy", onCopy);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("ng:share-location", shareLocation);
    window.addEventListener("ng:contact-sent", sent);
    window.addEventListener("ng:consent-updated", consent);
    window.addEventListener("storage", sync);
    consent();

    return () => {
      enabled = false;
      onRouteChange.current = () => {};
      window.removeEventListener("ng:share-location", shareLocation);
      clearInterval(timer);
      record.current = () => {};
      inputs.forEach((type) => window.removeEventListener(type, activity));
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pageHide);
      document.removeEventListener("click", click, true);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("ng:contact-sent", sent);
      window.removeEventListener("ng:consent-updated", consent);
      window.removeEventListener("storage", sync);
    };
  }, [auth.authenticated, auth.pendingStep, auth.ownerDeviceExcluded]);

  useEffect(() => {
    if (resumeModalOpen) record.current("Resume");
  }, [resumeModalOpen]);

  useEffect(() => {
    if (assistantOpen) record.current("Assistant");
  }, [assistantOpen]);

  return null;
}
