"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { sections, type VisitEvent } from "@/lib/insights";
import { usePortfolio } from "./PortfolioProvider";

const key = "ng_visit_v1";
const timeout = 30 * 60_000;

type StoredVisit = {
  visitor: string;
  session: string;
  last: number;
  mailed?: boolean;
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
    if (auth.authenticated || auth.pendingStep) return;
    let current: VisitEvent | undefined;
    let active = Date.now();
    let lastFlush = 0;
    let enabled = false;
    let mailedSession = "";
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
        localStorage.setItem(key, JSON.stringify({ visitor, session, last: now, mailed }));
        if (mailed) mailedSession = session;
        if (current?.session === session) return;
        const params = new URLSearchParams(location.search);
        current = {
          visitor,
          session,
          event: "",
          kind: "page",
          path: pathRef.current,
          source:
            params.get("utm_source") ||
            (document.referrer ? new URL(document.referrer).hostname : "Direct"),
          campaign: params.get("utm_campaign") || "",
          times: {},
          clicks: [],
          depth: 0,
        };
        sharedPosition = undefined;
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
      window.removeEventListener("ng:contact-sent", sent);
      window.removeEventListener("ng:consent-updated", consent);
      window.removeEventListener("storage", sync);
    };
  }, [auth.authenticated, auth.pendingStep]);

  useEffect(() => {
    if (resumeModalOpen) record.current("Resume");
  }, [resumeModalOpen]);

  useEffect(() => {
    if (assistantOpen) record.current("Assistant");
  }, [assistantOpen]);

  return null;
}
