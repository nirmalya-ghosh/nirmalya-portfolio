"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import {
  AlertCircle,
  CheckCircle2,
  Fingerprint,
  Info,
  X,
} from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";
import { OwnerControlCenter, type VaultData } from "./OwnerControlCenter";

export function OwnerAuthModal() {
  const router = useRouter();
  const {
    authModalOpen,
    setAuthModalOpen,
    auth,
    refreshAuth,
    setEditMode,
    logoutOwner,
    notify,
    theme,
  } = usePortfolio();

  const isLight = theme === "light";

  const [busy, setBusy] = useState(false);
  const [showVault, setShowVault] = useState(true);
  const [vault, setVault] = useState<VaultData | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    text: string;
    tone: "error" | "success" | "info";
  } | null>(null);

  const loadVault = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/biometric/vault", { cache: "no-store" });
      if (res.ok) {
        setVault(await res.json());
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!authModalOpen || !auth.authenticated) return;
    const controller = new AbortController();
    void fetch("/api/auth/biometric/vault", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (response.ok && !controller.signal.aborted) setVault(await response.json());
      })
      .catch(() => {});
    return () => controller.abort();
  }, [authModalOpen, auth.authenticated]);

  const handlePasskeyVerify = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const optRes = await fetch("/api/auth/webauthn/authenticate");
      const options = await optRes.json();
      if (!optRes.ok) {
        const msg = options.error || "No passkey registered yet.";
        setStatusMsg({ text: msg, tone: "info" });
        setBusy(false);
        return;
      }
      const credential = await startAuthentication({ optionsJSON: options });
      const verifyRes = await fetch("/api/auth/webauthn/authenticate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) {
        setStatusMsg({ text: data.error || "Passkey verification failed", tone: "error" });
      } else {
        await refreshAuth();
        setEditMode(true);
        setStatusMsg({ text: "Passkey verified. Owner Edit Mode unlocked.", tone: "success" });
        notify("Passkey verified.", "success");
      }
    } catch (err) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "Passkey prompt cancelled",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterPasskey = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const optRes = await fetch("/api/auth/webauthn/register");
      const options = await optRes.json();
      if (!optRes.ok) {
        setStatusMsg({ text: options.error || "Sign in first to register a passkey.", tone: "error" });
        setBusy(false);
        return;
      }
      const credential = await startRegistration({ optionsJSON: options });
      const label = /iPhone|iPad/i.test(navigator.userAgent) ? "Apple Device Passkey"
        : /Android/i.test(navigator.userAgent) ? "Android Passkey" : "Device Passkey";
      const verifyRes = await fetch("/api/auth/webauthn/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential, deviceLabel: label }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) {
        setStatusMsg({ text: data.error || "Could not register passkey.", tone: "error" });
      } else {
        await refreshAuth();
        await loadVault();
        setEditMode(true);
        setStatusMsg({ text: `${label} registered in your Biometric Vault!`, tone: "success" });
        notify("Passkey registered.", "success");
      }
    } catch (err) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "Passkey enrollment cancelled",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const closeAuthModal = useCallback(async () => {
    setAuthModalOpen(false);
    if (auth.authenticated || auth.pendingStep) {
      await logoutOwner();
    }
  }, [auth.authenticated, auth.pendingStep, logoutOwner, setAuthModalOpen]);

  const handleDeleteVaultItem = async (params: string) => {
    const res = await fetch(`/api/auth/biometric/vault?${params}`, { method: "DELETE" });
    if (res.ok) {
      await refreshAuth();
      await loadVault();
      notify("Vault entry removed", "info");
    } else {
      const body = await res.json();
      setStatusMsg({ text: body.error || "Could not remove the entry.", tone: "error" });
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => void closeAuthModal()}
          className="owner-dialog-overlay fixed inset-0 z-[95] bg-slate-950/50 backdrop-blur-md grid grid-rows-[minmax(0,1fr)] place-items-center"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Developer Access"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full min-w-0 rounded-3xl border shadow-2xl flex flex-col max-h-full sm:max-h-[86dvh] overflow-hidden backdrop-blur-2xl ${
              auth.authenticated ? "max-w-[540px]" : "max-w-md"
            } ${
              isLight
                ? "bg-gradient-to-br from-blue-500/14 via-sky-400/12 to-indigo-500/16 bg-white/75 border-white/75 text-slate-950"
                : "bg-gradient-to-br from-blue-900/35 via-sky-900/20 to-indigo-950/40 bg-slate-950/80 border-white/20 text-slate-100"
            }`}
          >
            {/* 2. Pinned Main Header Section */}
            <div
              className={`px-4 py-3.5 sm:px-6 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
                isLight ? "border-slate-900/10 bg-white/30" : "border-white/10 bg-white/[0.03]"
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] ${
                    isLight ? "text-blue-700" : "text-sky-400"
                  }`}
                >
                  BIOMETRIC OWNER SECURITY
                </p>
                <h2
                  className={`text-lg sm:text-[22px] font-bold tracking-tight leading-tight mt-0.5 truncate ${
                    isLight ? "text-slate-950" : "text-white"
                  }`}
                >
                  {auth.authenticated ? "Owner Control Center"
                    : auth.pendingStep === "enroll" ? "Register a Passkey"
                      : auth.pendingStep === "verify" ? "Verify Your Passkey" : "Owner Sign-In"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => void closeAuthModal()}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isLight
                    ? "liquid-pill text-slate-700 hover:text-slate-950"
                    : "liquid-pill text-slate-300 hover:text-white"
                }`}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 sm:space-y-5">
              {/* 3. Biometric Verification Status Banner */}
              {statusMsg && (
                <div
                  role="status"
                  className={`rounded-xl px-3.5 py-2.5 text-[13px] font-medium border flex items-center gap-2.5 leading-snug ${
                    statusMsg.tone === "error"
                      ? isLight
                        ? "bg-rose-50/90 border-rose-200 text-rose-800"
                        : "bg-rose-500/12 border-rose-500/30 text-rose-300"
                      : statusMsg.tone === "success"
                        ? isLight
                          ? "bg-emerald-50/90 border-emerald-200 text-emerald-900"
                          : "bg-emerald-500/12 border-emerald-500/30 text-emerald-300"
                        : isLight
                          ? "bg-blue-50/90 border-blue-200 text-blue-900"
                          : "bg-blue-500/12 border-blue-500/30 text-blue-300"
                  }`}
                >
                  {statusMsg.tone === "error" ? (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  ) : statusMsg.tone === "success" ? (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        isLight ? "text-emerald-600" : "text-emerald-400"
                      }`}
                    />
                  ) : (
                    <Info
                      className={`w-4 h-4 shrink-0 ${
                        isLight ? "text-blue-600" : "text-blue-400"
                      }`}
                    />
                  )}
                  <span className="min-w-0 flex-1 break-words">{statusMsg.text}</span>
                </div>
              )}

              {auth.authenticated ? (
                <OwnerControlCenter
                  isLight={isLight}
                  email={auth.email}
                  method={auth.method}
                  showVault={showVault}
                  onToggleVault={() => setShowVault((v) => !v)}
                  vault={vault}
                  busy={busy}
                  onRegisterPasskey={handleRegisterPasskey}
                  onDeleteVaultItem={handleDeleteVaultItem}
                  onOpenStudio={() => {
                    setEditMode(true);
                    setAuthModalOpen(false);
                    window.dispatchEvent(
                      new CustomEvent("ng:open-studio", { detail: { tab: "Hero & Bio" } })
                    );
                  }}
                  onEditProjects={() => {
                    setEditMode(true);
                    setAuthModalOpen(false);
                    router.push("/projects");
                  }}
                  onEditCertificates={() => {
                    setEditMode(true);
                    setAuthModalOpen(false);
                    router.push("/achievements");
                  }}
                  onInlineEdit={() => {
                    setEditMode(true);
                    setAuthModalOpen(false);
                  }}
                  onExitAndLock={async () => {
                    setAuthModalOpen(false);
                    await logoutOwner();
                  }}
                />
              ) : auth.pendingStep ? (
                <div className="space-y-4">
                  <p className="text-sm">
                    Signed in as <strong className="[overflow-wrap:anywhere]">{auth.email}</strong>. Use your device PIN, biometric unlock, or security key to continue.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={auth.pendingStep === "enroll" ? handleRegisterPasskey : handlePasskeyVerify}
                    className="w-full min-h-11 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <Fingerprint className="w-4 h-4" />
                    {auth.pendingStep === "enroll" ? "Register a Passkey" : "Continue with Passkey"}
                  </button>
                  <button type="button" onClick={logoutOwner} className="w-full h-9 text-xs font-medium">
                    Cancel &amp; Sign Out
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <div className="liquid-glass-droplet rounded-2xl px-3 py-2 border border-blue-500/35">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                      Step 1 · Active
                    </p>
                    <p className="text-xs font-semibold mt-0.5 truncate">Google Identity</p>
                  </div>
                  <div className="liquid-glass-droplet rounded-2xl px-3 py-2 opacity-75">
                    <p className="text-[10px] font-semibold uppercase tracking-wider opacity-65">
                      Step 2 · Next
                    </p>
                    <p className="text-xs font-medium mt-0.5 truncate">Passkey</p>
                  </div>
                </div>

                <div className="liquid-glass-droplet rounded-2xl p-3.5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
                    Authorized Owner Account
                  </p>
                  <p
                    className={`text-xs sm:text-sm font-bold truncate ${
                      isLight ? "text-slate-950" : "text-sky-300"
                    }`}
                  >
                    nirmalyaghosh2127@gmail.com
                  </p>
                  <p className="text-[12px] opacity-80 leading-relaxed">
                    Sign in with Google, then verify your passkey to unlock Owner Studio.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (auth.googleConfigured) window.location.assign(new URL("/api/auth/google", window.location.origin));
                  }}
                  className="w-full h-12 px-4 rounded-2xl liquid-glass-blue glass-shimmer text-sm font-semibold flex items-center justify-center gap-2.5 shadow-lg transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
                    <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.2 14.2c-.2-.7-.4-1.5-.4-2.2s.1-1.5.4-2.2V6.7H1.2C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.3l4-3.1z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.7l4 3.1c1-2.9 3.7-5 6.8-5z"
                      />
                    </svg>
                  </span>
                  <span>Continue with Google</span>
                </button>

              </div>
            )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
