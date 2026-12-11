"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Fingerprint,
  Info,
  ScanFace,
  X,
  Mail,
} from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";
import { LiveFaceScanner } from "./LiveFaceScanner";
import { OwnerControlCenter, type VaultData } from "./OwnerControlCenter";
import { preloadFaceEngine } from "@/lib/face-engine";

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
  const [cameraMode, setCameraMode] = useState<"enroll" | "verify" | "replace" | null>(null);
  const [deviceLabel, setDeviceLabel] = useState("Primary Face ID");
  const [showVault, setShowVault] = useState(true);
  const [vault, setVault] = useState<VaultData | null>(null);
  const [isWindowsDesktop, setIsWindowsDesktop] = useState(false);
  const [hasPlatformFingerprint, setHasPlatformFingerprint] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    text: string;
    tone: "error" | "success" | "info";
  } | null>(null);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isWin = /Windows/i.test(ua) && !/Phone|Mobile|Android/i.test(ua);
    setIsWindowsDesktop(isWin);

    if (!isWin && window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) {
      window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then((avail) => setHasPlatformFingerprint(avail))
        .catch(() => setHasPlatformFingerprint(false));
    } else {
      setHasPlatformFingerprint(false);
    }
  }, []);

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
    if (authModalOpen) {
      // Pre-warm neural Face ID models + WebGL shaders before the user clicks scan
      preloadFaceEngine();
    }
    if (authModalOpen && auth.authenticated) {
      loadVault();
    }
    if (!authModalOpen) {
      setCameraMode(null);
    }
  }, [authModalOpen, auth.authenticated, loadVault]);

  const handleFaceSuccess = useCallback(
    async ({ message }: { message: string }) => {
      setCameraMode(null);
      await refreshAuth();
      await loadVault();
      setEditMode(true);
      setStatusMsg({ text: message, tone: "success" });
      notify(message, "success");
    },
    [refreshAuth, loadVault, setEditMode, notify]
  );

  const handleFingerprintVerify = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const optRes = await fetch("/api/auth/webauthn/authenticate");
      const options = await optRes.json();
      if (!optRes.ok) {
        const msg = options.error || "No mobile/device fingerprint registered yet.";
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
        setStatusMsg({ text: data.error || "Fingerprint verification failed", tone: "error" });
      } else {
        await refreshAuth();
        setEditMode(true);
        setStatusMsg({ text: "Fingerprint verified! Owner Edit Mode unlocked.", tone: "success" });
        notify("Fingerprint verified!", "success");
      }
    } catch (err) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "Fingerprint prompt cancelled",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterFingerprint = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const optRes = await fetch("/api/auth/webauthn/register");
      const options = await optRes.json();
      if (!optRes.ok) {
        setStatusMsg({ text: options.error || "Sign in first to register fingerprint.", tone: "error" });
        setBusy(false);
        return;
      }
      const credential = await startRegistration({ optionsJSON: options });
      const label = /iPhone|iPad/i.test(navigator.userAgent)
        ? "iPhone Touch/Face Biometric"
        : /Android/i.test(navigator.userAgent)
          ? "Android Fingerprint"
          : "Device Fingerprint";
      const verifyRes = await fetch("/api/auth/webauthn/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential, deviceLabel: label }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) {
        setStatusMsg({ text: data.error || "Could not register fingerprint.", tone: "error" });
      } else {
        await refreshAuth();
        await loadVault();
        setEditMode(true);
        setStatusMsg({ text: `${label} registered in your Biometric Vault!`, tone: "success" });
        notify("Device Fingerprint registered!", "success");
      }
    } catch (err) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "Fingerprint enrollment cancelled",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const closeAuthModal = useCallback(async () => {
    setCameraMode(null);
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
      notify("Biometric entry removed", "info");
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
          className="fixed inset-0 z-[95] bg-slate-950/50 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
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
            className={`w-full rounded-3xl border shadow-2xl flex flex-col max-h-[86dvh] overflow-hidden backdrop-blur-2xl ${
              auth.authenticated && !cameraMode ? "max-w-[540px]" : "max-w-md"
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
                  {cameraMode
                    ? cameraMode === "verify"
                      ? "Live Neural Face Verification"
                      : "Register Live Face ID"
                    : auth.authenticated
                      ? "Owner Control Center"
                      : auth.pendingStep === "enroll"
                        ? "Step 2: Register Biometrics"
                        : auth.pendingStep === "verify"
                          ? "Step 2: Biometric Verification"
                          : "Owner Sign-In"}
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

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 sm:space-y-5">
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

              {/* ACTIVE CAMERA FACE ID SCANNER */}
              {cameraMode ? (
                <LiveFaceScanner
                  mode={cameraMode === "verify" ? "verify" : "enroll"}
                  label={deviceLabel}
                  replaceAll={cameraMode === "replace"}
                  onCancel={() => setCameraMode(null)}
                  onSuccess={handleFaceSuccess}
                />
              ) : auth.authenticated ? (
                <OwnerControlCenter
                  isLight={isLight}
                  email={auth.email}
                  method={auth.method}
                  faceCount={auth.faceCount || 0}
                  fingerprintCount={auth.fingerprintCount || 0}
                  showVault={showVault}
                  onToggleVault={() => setShowVault((v) => !v)}
                  vault={vault}
                  isWindowsDesktop={isWindowsDesktop}
                  hasPlatformFingerprint={hasPlatformFingerprint}
                  busy={busy}
                  onAddFace={() => {
                    setDeviceLabel(
                      /Mobile|Android|iPhone/i.test(navigator.userAgent)
                        ? "Mobile Face ID"
                        : "Laptop Face ID"
                    );
                    setCameraMode("enroll");
                  }}
                  onReregisterFace={() => {
                    setDeviceLabel("Updated Face ID");
                    setCameraMode("replace");
                  }}
                  onRegisterFingerprint={handleRegisterFingerprint}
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
              ) : auth.pendingStep === "enroll" ? (
              /* STEP 2A: FIRST-TIME BIOMETRIC REGISTRATION */
              <div className="space-y-4">
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-[13px] flex items-start gap-2.5 leading-snug ${
                    isLight
                      ? "bg-emerald-50/90 border-emerald-200 text-emerald-900"
                      : "bg-emerald-500/10 border-emerald-500/25 text-emerald-200"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isLight ? "text-emerald-600" : "text-emerald-400"
                    }`}
                  />
                  <span>
                    Google verified as <strong className="tabular-nums">{auth.email}</strong>. Register
                    your live Face ID (and optionally Fingerprint on mobile) to lock your vault.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDeviceLabel(isWindowsDesktop ? "Laptop Face ID" : "Primary Face ID");
                    setCameraMode("enroll");
                  }}
                  className="w-full h-11 px-4 rounded-[11px] bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <Camera className="w-4 h-4" />
                  Register Live Face ID (Camera Scan)
                </button>

                {!isWindowsDesktop && hasPlatformFingerprint ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRegisterFingerprint}
                    className={`w-full h-11 px-4 rounded-[11px] border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                      isLight
                        ? "bg-white border-slate-200 text-slate-900 hover:bg-slate-50"
                        : "bg-white/[0.05] border-white/12 text-slate-100 hover:bg-white/[0.1]"
                    }`}
                  >
                    <Fingerprint
                      className={`w-4 h-4 ${isLight ? "text-emerald-600" : "text-emerald-400"}`}
                    />
                    Register Device Fingerprint
                  </button>
                ) : (
                  <p className={`text-[12px] text-center px-2 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    No fingerprint scanner on this Windows PC? Register Face ID above now, and add
                    your phone&apos;s fingerprint anytime from your mobile browser inside Owner
                    Biometric Vault.
                  </p>
                )}

                <button
                  type="button"
                  onClick={logoutOwner}
                  className={`w-full h-9 rounded-lg text-xs font-medium transition-colors ${
                    isLight
                      ? "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                      : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  Cancel &amp; Sign Out
                </button>
              </div>
            ) : auth.pendingStep === "verify" ? (
              /* STEP 2B: REAL-TIME BIOMETRIC VERIFICATION */
              <div className="space-y-4">
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-[13px] flex items-start gap-2.5 leading-snug ${
                    isLight
                      ? "bg-emerald-50/90 border-emerald-200 text-emerald-900"
                      : "bg-emerald-500/10 border-emerald-500/25 text-emerald-200"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isLight ? "text-emerald-600" : "text-emerald-400"
                    }`}
                  />
                  <span>
                    Google verified as <strong className="tabular-nums">{auth.email}</strong>. Match
                    your live Face ID or registered Fingerprint to unlock editing.
                  </span>
                </div>

                {auth.hasFaceId && (
                  <button
                    type="button"
                    onClick={() => setCameraMode("verify")}
                    className="w-full h-11 px-4 rounded-[11px] bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <ScanFace className="w-4 h-4" />
                    Verify with Live Face ID (Camera)
                  </button>
                )}

                {!isWindowsDesktop && hasPlatformFingerprint && auth.hasFingerprint && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleFingerprintVerify}
                    className="w-full h-11 px-4 rounded-[11px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Fingerprint className="w-4 h-4" />
                    Verify with Device Fingerprint
                  </button>
                )}

                {!auth.hasFaceId && auth.hasFingerprint && isWindowsDesktop ? (
                  <p className={`text-xs text-center ${isLight ? "text-amber-700" : "text-amber-400"}`}>
                    No Face ID enrolled yet—only a mobile fingerprint is enrolled. Verify from that
                    mobile device and add Face ID inside Biometric Vault.
                  </p>
                ) : !auth.hasFaceId && !auth.hasFingerprint ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDeviceLabel(isWindowsDesktop ? "Laptop Face ID" : "Primary Face ID");
                      setCameraMode("enroll");
                    }}
                    className="w-full h-11 px-4 rounded-[11px] bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    Register Live Face ID (Camera Scan)
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={logoutOwner}
                  className={`w-full h-9 rounded-lg text-xs font-medium transition-colors ${
                    isLight
                      ? "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                      : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  Cancel &amp; Sign Out
                </button>
              </div>
            ) : (
              /* STEP 1: GOOGLE SIGN-IN */
              <div className="space-y-4">
                {/* 2-Step Verification Progress Stepper */}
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
                    <p className="text-xs font-medium mt-0.5 truncate">Face / Fingerprint</p>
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
                    Verify your Google account first, then unlock Owner Studio with live Face ID
                    or your registered device Fingerprint.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (auth.googleConfigured) window.location.href = "/api/auth/google";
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

                <div className="liquid-glass-droplet rounded-2xl px-3.5 py-2.5 text-[11.5px] flex items-center gap-2.5 opacity-85">
                  <ScanFace
                    className={`w-4 h-4 shrink-0 ${isLight ? "text-blue-600" : "text-sky-400"}`}
                  />
                  <span>
                    Step 2 (Live Camera Face ID / Mobile Fingerprint) unlocks automatically right
                    after Google Sign-In.
                  </span>
                </div>
              </div>
            )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
