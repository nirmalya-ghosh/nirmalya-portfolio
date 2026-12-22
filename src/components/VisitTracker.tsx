"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { publicPath } from "@/lib/traffic";
import { isProjectPage, sections, type TechMeta, type VisitEvent } from "@/lib/insights";
import { usePortfolio } from "./PortfolioProvider";


const timeout = 10 * 60_000;

type StoredVisit = {
  schema?:number;
  visitor: string;
  session: string;
  last: number;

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

function readStored(key: string): StoredVisit | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    const valid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
    return v &&
      valid.test(v.session) &&
      valid.test(v.visitor) &&
      Number.isSafeInteger(v.last) &&
      v.last <= Date.now() + 1000
      ? v
      : null;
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
  const { auth, authModalOpen, resumeModalOpen, assistantOpen } = usePortfolio();
  const record = useRef<(action: string) => void>(() => {});
  const page = useRef({ path: "", id: "", session: "" });
  useEffect(() => {
    const ownerVisit = ["OWNER_AUTHENTICATED","OWNER_DEVICE"].includes(auth.eligibility || "");
    const key = ownerVisit ? "ng_owner_visit" : "ng_visit_v1";
    if (
      !publicPath.test(path) ||
      authModalOpen ||
      (!ownerVisit && auth.authenticated) ||
      auth.pendingStep ||
      (!ownerVisit && auth.ownerDeviceExcluded !== false) ||
      !ownerVisit && !["ELIGIBLE_VISITOR", "SUSPECTED_AUTOMATION"].includes(auth.eligibility || "") ||
      navigator.webdriver
    )
      return;
    const tab = crypto.randomUUID();
    let channel:BroadcastChannel|null=null
 try{channel=new BroadcastChannel("ng_activity")}catch{/* Storage events remain available. */}
    const leaderKey = "ng_focus";
    let live = true,
      contactOpened = false,
      active = performance.now(),
      tick = active,
      lastFlush = active,
      fraction = 0;
    let current: VisitEvent | undefined;
    let lastClick = "",
      clicked = -Infinity;
    const permitted = () => {
      try {
        const c = JSON.parse(localStorage.getItem("ng_cookie_consent") || "null");
        return (
          live &&
          c?.analytics === true && (!ownerVisit || c.relay === true) &&
          c.networkDetails === true &&
          document.cookie.includes("ng_analytics=yes")
        );
      } catch {
        return false;
      }
    };
    let geo: number[] | undefined;
    function shareOnce(e: Event) {
      if (!permitted()) return;
      geo = (e as CustomEvent<number[]>).detail;
      if (current) send("activity");
    }
    function send(kind: VisitEvent["kind"], checkpoint = false, closing = false) {
      if (!current || !permitted()) return;
      const session = current.session;
      const body = JSON.stringify({
        ...current,
        geo, sharedOnce: !!geo,
        tab,
        pageView: page.current.id,
        timestamp: Date.now(),
        kind,
        checkpoint,
        closing,
        event: crypto.randomUUID(),
        tech: kind === "activity" ? undefined : collectTech(),
      });
      geo = undefined;
      current.times = {};
      current.clicks = [];
      lastFlush = performance.now();
      async function post(retry = true): Promise<void> {
        try {
          const res = await fetch("/api/insights", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: true,
          });
          if (res.status >= 500) throw Error();
          if (res.status === 200 && permitted()) {
            const { session: canonical } = await res.json();
            const v = readStored(key);
            if (
              v &&
              v.session === session &&
              canonical &&
              canonical !== session &&
              current?.session === session
            ) {
              current.session = canonical;
              page.current.session = canonical;
              localStorage.setItem(key, JSON.stringify({ ...v, session: canonical }));
            }
          }
        } catch {
          if (retry && permitted()) await post(false);
        }
      }
      void post();
    }
    const tabKey = "ng_open_" + tab;
    function markOpen() {
      if (current && permitted()) {
        try { localStorage.setItem(tabKey, current.session + ":" + Date.now()); } catch {}
      }
    }
    function leave(event: PageTransitionEvent) {
      if (!current || !permitted()) return;
      try {
        localStorage.removeItem(tabKey);
        if (event.persisted || readStored(key)?.session !== current.session) return;
        for (const name of Object.keys(localStorage)) {
          if (!name.startsWith("ng_open_")) continue;
          const [sid, at] = (localStorage.getItem(name) || "").split(":");
          if (Date.now() - Number(at) > 120000) localStorage.removeItem(name);
          else if (sid === current.session) return;
        }
        localStorage.setItem("ng_exit", current.session + ":" + Date.now());
        send("activity", true, true);
      } catch { /* Inactivity timeout remains available. */ }
    }
    function begin() {
      if (!permitted()) return;
      const prior = readStored(key),
        now = Date.now();
      const [exiting, exitAt] = (localStorage.getItem("ng_exit") || "").split(":");
      const closed = prior?.session === exiting && now - Number(exitAt) >= 5000;
      if (prior?.session === exiting) localStorage.removeItem("ng_exit");
      const fresh = closed || !prior || prior.schema!==2 || now - prior.last >= timeout;
      const visitor = prior?.visitor || crypto.randomUUID();
      const session = fresh ? crypto.randomUUID() : prior.session;
      const source = fresh
        ? detectSource()
        : { source: prior.source || "Direct", medium: prior.medium || "", campaign: prior.campaign || "" };
      try {
        localStorage.setItem(key, JSON.stringify({ schema:2,visitor, session, last: now, ...source }));
      } catch {
        return;
      }
      if (current?.session === session) return;
      current = {
        visitor,
        session,
        event: "",
        kind: "page",
        path,
        ...source,
        depth: 0,
        times: {},
        clicks: [],
      };
      markOpen();
      if (page.current.session !== session || page.current.path !== path) {
        page.current = { session, path, id: crypto.randomUUID() };
        send(fresh ? "start" : "page");
      }
    }
    function coordinate() {
      if (navigator.locks) void navigator.locks.request("ng_visit", begin).catch(()=>setTimeout(begin,40));
      else setTimeout(begin, Math.random() * 40);
    }
    function activity() {
      const now = performance.now();
      if (document.hidden || !permitted()) return;
      if (now - active > 60000) tick = now;
      active = now;
      if (!current || Date.now() - (readStored(key)?.last || 0) > 15000) coordinate();
    }
    function checkpoint() {
      if (current && permitted() && Object.keys(current.times).length && Date.now()-(readStored(key)?.last||0)<timeout) {
        send("activity", true);
      }
      try {
        if (localStorage.getItem(leaderKey)?.startsWith(tab)) localStorage.removeItem(leaderKey);
      } catch {}
      channel?.postMessage("release");
    }
    function visibility() {
      if (document.hidden) checkpoint();
      else {
        tick = performance.now();
        activity();
      }
    }
    record.current = (action) => {
      if (!permitted() || (action === lastClick && performance.now() - clicked < 450)) return;
      lastClick = action;
      clicked = performance.now();
      begin();
      if (current) {
        current.clicks = [action];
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
      } else if (isProjectPage(link.pathname)) record.current("Case study");
    }

    const emailCopied = () => record.current("Copy email");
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

    function heartbeat() {
      const now = performance.now(),
        delta = now - tick;
      tick = now;
      if (
        !current ||
        !permitted() ||
        document.hidden ||
        !document.hasFocus() ||
        now - active > 60000 ||
        delta > 2500
      )
        return;
      try {
        const [owner, stamp] = (localStorage.getItem(leaderKey) || "").split(":");
        if (owner && owner !== tab && Math.abs(Date.now() - Number(stamp)) < 2200) return;
        localStorage.setItem(leaderKey, tab + ":" + Date.now());
      } catch {
        return;
      }
      const stored = readStored(key);
      if (stored?.session !== current.session) return;
      fraction += delta;
      const seconds = Math.floor(fraction / 1000);
      fraction -= seconds * 1000;
      const section = visibleSection(path);
      current.times[section] = (current.times[section] || 0) + seconds;
      current.depth = Math.max(
        current.depth,
        Math.min(100, Math.round((100 * (scrollY + innerHeight)) / document.documentElement.scrollHeight)),
      );
      if (now - lastFlush >= 30000 || (now-active>=58000 && now-lastFlush>1500)) {
        begin();
        send("activity");
      }
    }
    const presence = setInterval(markOpen, 30000);
    window.addEventListener("pageshow", markOpen);
    const timer = setInterval(heartbeat, 1000);
    if (channel)
      channel.onmessage = () => {
        if (document.hasFocus()) tick = performance.now();
      };
    coordinate();
    window.addEventListener("focus", activity);
    window.addEventListener("blur", checkpoint);
    const inputs = ["scroll", "pointerdown", "keydown", "pointermove"];
    inputs.forEach((type) => window.addEventListener(type, activity, { passive: true }));
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("ng:position-once", shareOnce);
    window.addEventListener("pagehide", leave);
    document.addEventListener("click", click, true);
    document.addEventListener("copy", onCopy);
    window.addEventListener("ng:email-copied", emailCopied);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("ng:contact-sent", sent);

    return () => {
      if (current && Object.keys(current.times).length && permitted()) send("activity", true);
      live = false;
      channel?.close();
      window.removeEventListener("focus", activity);
      window.removeEventListener("blur", checkpoint);
      clearInterval(timer);
      clearInterval(presence);
      window.removeEventListener("pageshow", markOpen);
      try { localStorage.removeItem(tabKey); } catch {}
      record.current = () => {};
      inputs.forEach((type) => window.removeEventListener(type, activity));
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("ng:position-once", shareOnce);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("click", click, true);
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("ng:email-copied", emailCopied);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("ng:contact-sent", sent);
    };
  }, [path, authModalOpen, auth.eligibility, auth.authenticated, auth.pendingStep, auth.ownerDeviceExcluded]);

  useEffect(() => {
    if (resumeModalOpen) record.current("Resume");
  }, [resumeModalOpen]);

  useEffect(() => {
    if (assistantOpen) record.current("Assistant");
  }, [assistantOpen]);

  return null;
}
