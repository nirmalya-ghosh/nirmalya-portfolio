"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cookie, Settings2, ShieldCheck, X } from "lucide-react";

interface ConsentState {
  relay?: boolean;
  networkDetails: boolean;
  analytics: boolean;
  essential: boolean;
  preferences: boolean;
  savedAt: string;
}

const CONSENT_KEY = "ng_cookie_consent";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);

  const [analytics, setAnalytics] = useState(false);
  const [locationOnce, setLocationOnce] = useState(false);
  const [preferences, setPreferences] = useState(true);

  useEffect(() => {
    const restore = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(CONSENT_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<ConsentState>;
          setAnalytics(parsed.analytics === true);
          if ((parsed.analytics && !document.cookie.includes("ng_analytics=yes")) || typeof parsed.analytics !== "boolean" || (parsed.analytics && (!parsed.networkDetails || !parsed.relay)))
            setVisible(true);
          if (typeof parsed.preferences === "boolean") setPreferences(parsed.preferences);
        } else {
          setVisible(true);
        }
      } catch {
        setVisible(true);
      }
    }, 0);
    const openHandler = () => {
      setShowPrefs(true);
      setVisible(true);
    };
    window.addEventListener("ng:open-cookie-consent", openHandler);
    return () => {
      clearTimeout(restore);
      window.removeEventListener("ng:open-cookie-consent", openHandler);
    };
  }, []);

  const persistConsent = (allowPrefs: boolean, analytics = false) => {
    const payload: ConsentState = {
      essential: true,
      networkDetails: analytics,
      relay: analytics,
      analytics,
      preferences: allowPrefs,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(payload));
      const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${CONSENT_KEY}=${allowPrefs ? "all" : "essential"}; max-age=31536000; path=/; SameSite=Lax${secureFlag}`;
      if (!allowPrefs) {
        localStorage.removeItem("ng-theme-v2");
      }
      document.cookie = `ng_analytics=${analytics?"yes":"no"}; max-age=31536000; path=/; SameSite=Lax${secureFlag}`;
      document.cookie = `ng_relay=${analytics?"yes":"no"}; max-age=31536000; path=/; SameSite=Lax${secureFlag}`;
      if(!analytics) {
        localStorage.removeItem("ng_visit_v1");
        localStorage.removeItem("ng_owner_visit");
      }
      if (analytics && locationOnce && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(({coords}) => {
          if (localStorage.getItem(CONSENT_KEY) === JSON.stringify(payload))
            window.dispatchEvent(new CustomEvent("ng:position-once", {detail:[coords.latitude,coords.longitude,coords.accuracy]}));
        }, () => {}, {maximumAge:0,timeout:15000,enableHighAccuracy:true});
      }
      setLocationOnce(false);
      window.dispatchEvent(new CustomEvent("ng:consent-updated", { detail: payload }));
    } catch {
      // ignore storage restrictions
    }
    setAnalytics(analytics);
    setPreferences(allowPrefs);
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="region"
          aria-label="Cookie Consent"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          className="fixed max-h-[75dvh] overflow-y-auto bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-4 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-md z-[90] liquid-glass-strong consent-panel rounded-3xl p-4 sm:p-5 shadow-2xl space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-2xl bg-blue-500/15 text-blue-400 border border-blue-400/25">
                <Cookie className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold">Cookies & Security Storage</h3>
                <p className="text-[11px] opacity-70">Privacy-first Liquid Glass experience</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => persistConsent(false)}
              className="p-1 rounded-full hover:bg-current/10"
              aria-label="Dismiss with essential cookies"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs opacity-80 leading-relaxed">
            Essential cookies secure owner sign-in. Preferences remember your theme. Optional analytics
            record repeat visits by browser ID, device, country, source, pages, clicks and time by
            section, plus anonymized heatmaps and session replays via Microsoft Clarity. The owner
            receives summaries with approximate city by email and in a private spreadsheet. Optional analytics also send the owner private Telegram arrival and exit reports with pseudonymous IDs, device, approximate area, pages, section time and clicks. You can change
            your choices in the footer.
          </p>
          {showPrefs && (
            <div className="space-y-2 pt-1 border-t border-current/10 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Essential Security Cookies
                </span>
                <span className="text-[10px] tabular-nums text-emerald-400">Always Active</span>
              </div>
              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="font-medium">Theme & UI Preferences</span>
                <input
                  type="checkbox"
                  checked={preferences}
                  onChange={(e) => setPreferences(e.target.checked)}
                />
              </label>
              <label className="flex items-center justify-between py-1 cursor-pointer">
                Visitor analytics
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => {
                    setAnalytics(e.target.checked); setLocationOnce(false);
                  }}
                />
              </label>
              {analytics && <label className="flex items-start gap-2 py-1">
                <input type="checkbox" checked={locationOnce} onChange={e => setLocationOnce(e.target.checked)} />
                Share my precise location once with the owner for visit diagnostics. Optional. Available for up to one hour in the bot. Requested Telegram messages may persist.
              </label>}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => persistConsent(true, true)}
              className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
            >
              Accept analytics &amp; preferences
            </button>
            <button
              type="button"
              onClick={() => persistConsent(false)}
              className="px-3.5 py-2 rounded-full bg-current/10 hover:bg-current/15 text-xs font-medium transition"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => (showPrefs ? persistConsent(preferences, analytics) : setShowPrefs(true))}
              className="px-3 py-2 rounded-full bg-current/5 hover:bg-current/10 text-xs font-medium flex items-center gap-1 ml-auto transition"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{showPrefs ? "Save" : "Preferences"}</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}