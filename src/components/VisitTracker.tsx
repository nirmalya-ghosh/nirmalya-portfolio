"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { sections, type VisitEvent } from "@/lib/insights";
import { usePortfolio } from "./PortfolioProvider";

const key = "ng_visit_v1";
const timeout = 30 * 60_000;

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

export function VisitTracker() {
  const path = usePathname();
  const { auth, resumeModalOpen, assistantOpen } = usePortfolio();
  const record = useRef<(action: string) => void>(() => {});
  useEffect(() => {
    if (auth.authenticated || auth.pendingStep) return;
    let current: VisitEvent | undefined;
    let active = Date.now();
    let lastFlush = 0;
    let enabled = false;
    function send(kind: VisitEvent["kind"], position?: GeolocationCoordinates) {
      if (!current) return;
      const body = JSON.stringify({
        ...current,
        kind,
        event: crypto.randomUUID(),
        networkDetails: true,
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
    function begin() {
      if (!enabled || document.hidden) return;
      const now = Date.now();
      try {
        const prior = JSON.parse(localStorage.getItem(key) || "null");
        const fresh = !prior || now - prior.last >= timeout;
        const visitor = prior?.visitor || crypto.randomUUID();
        const session = fresh ? crypto.randomUUID() : prior.session;
        localStorage.setItem(key, JSON.stringify({ visitor, session, last: now }));
        if (current?.session === session) return;
        const params = new URLSearchParams(location.search);
        current = {
          visitor,
          session,
          event: "",
          kind: "page",
          path,
          source:
            params.get("utm_source") ||
            (document.referrer ? new URL(document.referrer).hostname : "Direct"),
          campaign: params.get("utm_campaign") || "",
          times: {},
          clicks: [],
          depth: 0,
        };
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
          if (!saved?.analytics) localStorage.removeItem(key);
        } else begin();
      } catch {
        enabled = false;
      }
    }
    function shareLocation() {
      if (!enabled || !current || !navigator.geolocation) return;
      const visit = current;
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (enabled && current === visit) send("activity", coords);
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
    function summary() {
      if (current && (Object.keys(current.times).length || current.clicks.length)) send("summary");
    }
    function visibility() {
      if (document.hidden) summary();
      else {
        active = Date.now();
        begin();
      }
    }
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
      if (link.hasAttribute("download") || link.hasAttribute("data-resume-download"))
        record.current("Download");
      else if (link.protocol === "mailto:") record.current("Email");
      else if (link.protocol === "tel:") record.current("Phone");
      else if (link.hostname !== location.hostname) {
        const domain = link.hostname.replace(/^www\./, "");
        const site = new Map([
          ["github.com", "GitHub"],
          ["linkedin.com", "LinkedIn"],
          ["leetcode.com", "LeetCode"],
        ]);
        record.current(site.get(domain) || "External link");
      } else if (link.pathname.startsWith("/projects/")) record.current("Case study");
    }
    function sent() {
      record.current("Contact sent");
    }
    const timer = window.setInterval(() => {
      if (!enabled || document.hidden || !current || Date.now() - active > 60000) return;
      const section = visibleSection(path);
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
    document.addEventListener("click", click, true);
    window.addEventListener("ng:share-location", shareLocation);
    window.addEventListener("ng:contact-sent", sent);
    window.addEventListener("ng:consent-updated", consent);
    window.addEventListener("storage", sync);
    consent();
    return () => {
      summary();
      enabled = false;
      window.removeEventListener("ng:share-location", shareLocation);
      clearInterval(timer);
      record.current = () => {};
      inputs.forEach((type) => window.removeEventListener(type, activity));
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("click", click, true);
      window.removeEventListener("ng:contact-sent", sent);
      window.removeEventListener("ng:consent-updated", consent);
      window.removeEventListener("storage", sync);
    };
  }, [path, auth.authenticated, auth.pendingStep]);
  useEffect(() => {
    if (resumeModalOpen) record.current("Resume");
  }, [resumeModalOpen]);
  useEffect(() => {
    if (assistantOpen) record.current("Assistant");
  }, [assistantOpen]);
  return null;
}
