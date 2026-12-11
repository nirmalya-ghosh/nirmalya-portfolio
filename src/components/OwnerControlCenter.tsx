"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  ChevronDown,
  Fingerprint,
  FolderGit2,
  KeyRound,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";

export interface VaultData {
  faceTemplates: {
    id: string;
    label: string;
    sampleCount: number;
    createdAt: string;
    encrypted: string;
  }[];
  fingerprints: {
    id: string;
    deviceLabel: string;
    rpID: string;
    createdAt: string;
  }[];
}

interface OwnerControlCenterProps {
  isLight: boolean;
  email: string | null;
  method: string | null;
  faceCount: number;
  fingerprintCount: number;
  showVault: boolean;
  onToggleVault: () => void;
  vault: VaultData | null;
  isWindowsDesktop: boolean;
  hasPlatformFingerprint: boolean;
  busy: boolean;
  onAddFace: () => void;
  onReregisterFace: () => void;
  onRegisterFingerprint: () => void;
  onDeleteVaultItem: (params: string) => void;
  onOpenStudio: () => void;
  onEditProjects: () => void;
  onEditCertificates: () => void;
  onInlineEdit: () => void;
  onExitAndLock: () => void;
}

interface BiometricSubsectionProps {
  isLight: boolean;
  icon: React.ReactNode;
  title: string;
  actions: React.ReactNode;
  emptyText: string;
  children: React.ReactNode;
  hasItems: boolean;
}

/**
 * Reusable structured biometric subsection with consistent header alignment,
 * action placement, and bordered list container.
 */
function BiometricSubsection({
  isLight,
  icon,
  title,
  actions,
  emptyText,
  children,
  hasItems,
}: BiometricSubsectionProps) {
  return (
    <div className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
              isLight
                ? "bg-slate-100 border-slate-200 text-slate-700"
                : "bg-white/[0.06] border-white/10 text-slate-200"
            }`}
          >
            {icon}
          </span>
          <h4
            className={`text-[14px] font-semibold tracking-tight ${
              isLight ? "text-slate-900" : "text-slate-100"
            }`}
          >
            {title}
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      </div>

      {hasItems ? (
        <div
          className={`rounded-xl border divide-y overflow-hidden ${
            isLight
              ? "bg-white/45 border-white/65 divide-slate-900/10"
              : "bg-white/[0.04] border-white/12 divide-white/10"
          }`}
        >
          {children}
        </div>
      ) : (
        <p
          className={`text-xs rounded-xl border border-dashed px-3.5 py-2.5 ${
            isLight
              ? "border-slate-900/20 text-slate-600 bg-white/30"
              : "border-white/15 text-slate-400 bg-white/[0.02]"
          }`}
        >
          {emptyText}
        </p>
      )}
    </div>
  );
}

interface VaultRecordRowProps {
  isLight: boolean;
  title: string;
  subtitle: string;
  deleteTitle: string;
  onDelete: () => void;
  tabularSubtitle?: boolean;
}

/**
 * Reusable row inside a Biometric Subsection with two-level typography
 * and a restrained far-right destructive trigger.
 */
function VaultRecordRow({
  isLight,
  title,
  subtitle,
  deleteTitle,
  onDelete,
  tabularSubtitle = false,
}: VaultRecordRowProps) {
  return (
    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p
          className={`text-[14px] font-medium leading-snug break-words ${
            isLight ? "text-slate-900" : "text-slate-100"
          }`}
        >
          {title}
        </p>
        <p
          className={`text-[12px] leading-relaxed mt-0.5 break-words ${
            tabularSubtitle ? "tabular-nums" : ""
          } ${isLight ? "text-slate-600" : "text-slate-400"}`}
        >
          {subtitle}
        </p>
      </div>

      <button
        type="button"
        onClick={onDelete}
        title={deleteTitle}
        aria-label={deleteTitle}
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
          isLight
            ? "border-transparent text-rose-600 hover:bg-rose-50 hover:border-rose-200"
            : "border-transparent text-rose-400 hover:bg-rose-500/15 hover:border-rose-500/25"
        }`}
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

export function OwnerControlCenter({
  isLight,
  email,
  method,
  faceCount,
  fingerprintCount,
  showVault,
  onToggleVault,
  vault,
  isWindowsDesktop,
  hasPlatformFingerprint,
  busy,
  onAddFace,
  onReregisterFace,
  onRegisterFingerprint,
  onDeleteVaultItem,
  onOpenStudio,
  onEditProjects,
  onEditCertificates,
  onInlineEdit,
  onExitAndLock,
}: OwnerControlCenterProps) {
  const faceTemplates = vault?.faceTemplates || [];
  const fingerprints = vault?.fingerprints || [];

  return (
    <div className="space-y-4">
      {/* 4. Owner Account Information */}
      <div className="liquid-glass-droplet rounded-2xl px-3.5 py-3 flex items-center gap-3">
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
            isLight
              ? "bg-white/60 border-white/80 text-emerald-700 shadow-2xs"
              : "bg-emerald-500/15 border-emerald-500/25 text-emerald-400"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={`text-[13px] sm:text-[15px] font-semibold tracking-tight truncate ${
              isLight ? "text-slate-950" : "text-slate-100"
            }`}
          >
            {email}
          </p>
          <p
            className={`text-[11px] sm:text-[12px] leading-snug mt-0.5 break-words ${
              isLight ? "text-slate-700" : "text-slate-400"
            }`}
          >
            Verified via <span className="tabular-nums font-medium">{method}</span> · AES-256-GCM
            Vault
          </p>
        </div>
      </div>

      {/* 5, 6, 7. Unified Biometric Vault Card */}
      <section
        aria-label="Biometric Vault"
        className="liquid-glass-droplet rounded-2xl overflow-hidden"
      >
        {/* Section 5: Biometric Vault Header */}
        <div
          className={`px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 ${
            showVault
              ? isLight
                ? "border-b border-slate-900/10 bg-white/25"
                : "border-b border-white/10 bg-white/[0.02]"
              : isLight
                ? "bg-white/25"
                : "bg-white/[0.02]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <KeyRound
              className={`w-4 h-4 shrink-0 ${isLight ? "text-slate-700" : "text-blue-400"}`}
            />
            <h3
              className={`text-[15px] font-semibold tracking-tight ${
                isLight ? "text-slate-900" : "text-slate-100"
              }`}
            >
              Biometric Vault
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums border ${
                  isLight
                    ? "bg-slate-100 border-slate-200 text-slate-700"
                    : "bg-white/[0.06] border-white/10 text-slate-300"
                }`}
              >
                Face ID: {faceCount}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums border ${
                  isLight
                    ? "bg-slate-100 border-slate-200 text-slate-700"
                    : "bg-white/[0.06] border-white/10 text-slate-300"
                }`}
              >
                Fingerprint: {fingerprintCount}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleVault}
            aria-expanded={showVault}
            className={`h-8 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isLight
                ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                : "text-slate-300 hover:text-white hover:bg-white/10"
            }`}
          >
            <span>{showVault ? "Hide" : "Show"}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                showVault ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {showVault && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className={`divide-y overflow-hidden ${
                isLight ? "divide-slate-200/80" : "divide-white/10"
              }`}
            >
              {/* 6. Encrypted Face Templates */}
              <BiometricSubsection
                isLight={isLight}
                icon={<ScanFace className="w-4 h-4" />}
                title="Encrypted Face Templates"
                hasItems={faceTemplates.length > 0}
                emptyText="No encrypted face templates enrolled yet."
                actions={
                  <>
                    <button
                      type="button"
                      onClick={onAddFace}
                      className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Face</span>
                    </button>
                    {faceCount > 0 && (
                      <button
                        type="button"
                        onClick={onReregisterFace}
                        className={`h-8 px-3 rounded-lg border text-[12px] font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                          isLight
                            ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                            : "bg-white/[0.05] border-white/12 text-slate-200 hover:bg-white/[0.1]"
                        }`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Re-register</span>
                      </button>
                    )}
                  </>
                }
              >
                {faceTemplates.map((f) => (
                  <VaultRecordRow
                    key={f.id}
                    isLight={isLight}
                    title={f.label}
                    subtitle={`${f.sampleCount} samples · ${f.encrypted}`}
                    deleteTitle="Delete Face Template"
                    onDelete={() => onDeleteVaultItem(`faceId=${encodeURIComponent(f.id)}`)}
                  />
                ))}
              </BiometricSubsection>

              {/* 7. Device Fingerprints */}
              <BiometricSubsection
                isLight={isLight}
                icon={<Fingerprint className="w-4 h-4" />}
                title="Device Fingerprints"
                hasItems={fingerprints.length > 0}
                emptyText="No device fingerprints registered yet."
                actions={
                  !isWindowsDesktop && hasPlatformFingerprint ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onRegisterFingerprint}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[12px] font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Register This Device</span>
                    </button>
                  ) : (
                    <span
                      className={`text-[11px] font-medium inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
                        isLight
                          ? "bg-white border-slate-200 text-slate-600"
                          : "bg-white/[0.04] border-white/10 text-slate-400"
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span>Open on phone to add fingerprint</span>
                    </span>
                  )
                }
              >
                {fingerprints.map((fp) => (
                  <VaultRecordRow
                    key={fp.id}
                    isLight={isLight}
                    title={fp.deviceLabel}
                    subtitle={fp.rpID}
                    deleteTitle="Remove Fingerprint"
                    tabularSubtitle
                    onDelete={() =>
                      onDeleteVaultItem(`fingerprintId=${encodeURIComponent(fp.id)}`)
                    }
                  />
                ))}
              </BiometricSubsection>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 8 & 9. Content, Project & Certificate Management */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={onOpenStudio}
          className="w-full h-11 px-4 rounded-[11px] bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <Pencil className="w-4 h-4 shrink-0" />
          <span>Edit All Website Writings &amp; Headings</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onEditProjects}
            className="liquid-glass-droplet h-11 px-3 rounded-xl text-xs sm:text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <FolderGit2
              className={`w-4 h-4 shrink-0 ${isLight ? "text-blue-600" : "text-blue-400"}`}
            />
            <span className="truncate">Edit Projects</span>
          </button>

          <button
            type="button"
            onClick={onEditCertificates}
            className="liquid-glass-droplet h-11 px-3 rounded-xl text-xs sm:text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Award
              className={`w-4 h-4 shrink-0 ${isLight ? "text-amber-600" : "text-amber-400"}`}
            />
            <span className="truncate">Edit Certificates</span>
          </button>
        </div>
      </div>

      {/* 10. Primary Edit Session & Security Lock Footer */}
      <div
        className={`pt-4 border-t grid grid-cols-1 sm:grid-cols-12 gap-3 ${
          isLight ? "border-slate-200/80" : "border-white/10"
        }`}
      >
        <button
          type="button"
          onClick={onInlineEdit}
          className="sm:col-span-7 h-11 px-4 rounded-[11px] bg-blue-600 hover:bg-blue-700 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <Pencil className="w-4 h-4 shrink-0" />
          <span>On-Page Inline Edit Mode</span>
        </button>

        <button
          type="button"
          onClick={onExitAndLock}
          className={`sm:col-span-5 h-11 px-4 rounded-[11px] border text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
            isLight
              ? "bg-rose-50/80 border-rose-200 text-rose-700 hover:bg-rose-100/80"
              : "bg-rose-500/12 border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Exit &amp; Lock</span>
        </button>
      </div>
    </div>
  );
}
