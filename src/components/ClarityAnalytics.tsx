"use client";

import { usePathname } from "next/navigation";
import { publicPath } from "@/lib/traffic";
import { useEffect } from "react";
import { usePortfolio } from "./PortfolioProvider";

const PROJECT_ID = (process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || "zvwvpsbo5m").trim();
const VALID_ID = /^[a-z0-9]{6,20}$/i.test(PROJECT_ID);
const CONSENT_KEY = "ng_cookie_consent";
const SCRIPT_ID = "ms-clarity-tag";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

function hasAnalyticsConsent() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null");
    return saved?.analytics === true;
  } catch {
    return false;
  }
}

function ensureClarityStub(): ClarityFn {
  if (typeof window.clarity === "function") return window.clarity;
  const stub: ClarityFn = (...args: unknown[]) => {
    (stub.q = stub.q || []).push(args);
  };
  window.clarity = stub;
  return stub;
}

function loadClarityScript() {
  if (document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${PROJECT_ID}`;
  document.head.appendChild(script);
}

export function ClarityAnalytics() {
  const path = usePathname();
  const { auth, authModalOpen } = usePortfolio();

  useEffect(() => {
    if (!VALID_ID) return;

    const isOwner = auth.authenticated || Boolean(auth.pendingStep) || auth.ownerDeviceExcluded !== false;
    const isProductionHost = window.location.hostname === "nirmalya-portfolio.vercel.app";

    const syncClarity = () => {
      const allowed =
        publicPath.test(path) &&
        !navigator.webdriver &&
        !authModalOpen &&
        auth.eligibility === "ELIGIBLE_VISITOR" &&
        isProductionHost &&
        !isOwner &&
        hasAnalyticsConsent();

      if (allowed) {
        const clarity = ensureClarityStub();
        loadClarityScript();
        clarity("consentv2", {
          ad_Storage: "denied",
          analytics_Storage: "granted",
        });
      } else if (typeof window.clarity === "function") {
        window.clarity("consentv2", {
          ad_Storage: "denied",
          analytics_Storage: "denied",
        });
        window.clarity("stop");
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === CONSENT_KEY || !event.key) syncClarity();
    };

    syncClarity();
    window.addEventListener("ng:consent-updated", syncClarity);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("ng:consent-updated", syncClarity);
      window.removeEventListener("storage", onStorage);
    };
  }, [path, authModalOpen, auth.eligibility, auth.authenticated, auth.pendingStep, auth.ownerDeviceExcluded]);

  return null;
}
