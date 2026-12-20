"use client";

import React, { useState } from "react";
import {
  Cpu,
  Globe,
  Lock,
  Palette,
  Sparkles,
} from "lucide-react";
import { SkillItem } from "@/types/portfolio";

export const SKILL_ICON_OPTIONS: { key: string; label: string }[] = [
  { key: "auto", label: "Auto-detect from Name" },
  { key: "python", label: "Python" },
  { key: "cpp", label: "C++" },
  { key: "c", label: "C" },
  { key: "java", label: "Java" },
  { key: "react", label: "React / Next.js" },
  { key: "typescript", label: "TypeScript / JS" },
  { key: "nodejs", label: "Node.js / Express" },
  { key: "database", label: "SQL / MongoDB" },
  { key: "tailwind", label: "Tailwind / Figma" },
  { key: "git", label: "Git / GitHub" },
  { key: "linux", label: "Linux / Shell" },
  { key: "docker", label: "Docker / Containers" },
  { key: "security", label: "Security / AppSec" },
  { key: "aiml", label: "AI / ML" },
  { key: "data", label: "Data Analysis" },
  { key: "llm", label: "LLM / Structured AI" },
  { key: "dsa", label: "DSA / Algorithms" },
  { key: "system", label: "System Design" },
  { key: "api", label: "REST APIs" },
];

const DEFAULT_PROFICIENCY_BY_ID: Record<string, number> = {
  s1: 94,
  s2: 88,
  s3: 87,
  s4: 90,
  s5: 92,
  s6: 86,
  s7: 82,
  s8: 95,
  s9: 80,
  s10: 93,
  s11: 91,
  s12: 86,
  s13: 89,
  s14: 85,
  s15: 92,
  s16: 94,
  s17: 86,
  s18: 79,
  s19: 84,
};

export function getSkillProficiency(skill: SkillItem): number {
  if (typeof skill.proficiency === "number" && Number.isFinite(skill.proficiency)) {
    return Math.max(0, Math.min(100, Math.round(skill.proficiency)));
  }
  return DEFAULT_PROFICIENCY_BY_ID[skill.id] ?? 84;
}

export function resolveSkillIconKey(skill: SkillItem): string {
  if (skill.iconKey && skill.iconKey !== "auto") return skill.iconKey;
  const n = skill.name.toLowerCase();
  if (n.includes("python")) return "python";
  if (n.includes("c++") || n.includes("cpp")) return "cpp";
  if (/\bc\b/.test(n)) return "c";
  if (n.includes("java") && !n.includes("javascript")) return "java";
  if (n.includes("react") || n.includes("next")) return "react";
  if (n.includes("typescript") || n.includes("javascript")) return "typescript";
  if (n.includes("node") || n.includes("express")) return "nodejs";
  if (n.includes("sql") || n.includes("mongo") || n.includes("supabase") || n.includes("postgres"))
    return "database";
  if (n.includes("tailwind") || n.includes("figma") || n.includes("css")) return "tailwind";
  if (n.includes("git")) return "git";
  if (n.includes("linux") || n.includes("bash") || n.includes("shell")) return "linux";
  if (n.includes("docker") || n.includes("container") || n.includes("kubernetes")) return "docker";
  if (n.includes("hacking") || n.includes("security") || n.includes("auth")) return "security";
  if (n.includes("llm") || n.includes("structured") || n.includes("prompt")) return "llm";
  if (n.includes("data") && n.includes("struct")) return "dsa";
  if (n.includes("data") || n.includes("pandas") || n.includes("analytics")) return "data";
  if (n.includes("ai") || n.includes("ml") || n.includes("neural")) return "aiml";
  if (n.includes("system") || n.includes("arch")) return "system";
  if (n.includes("rest") || n.includes("api")) return "api";
  return skill.category === "AI & Data"
    ? "aiml"
    : skill.category === "DSA & Core"
      ? "dsa"
      : skill.category === "Full-Stack"
        ? "react"
        : "security";
}

function OfficialTechSvg({ iconKey }: { iconKey: string }) {
  switch (iconKey) {
    case "python":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#3776AB"
            d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v1.9h3.9v.6H6.6S4 6 4 9.8c0 3.8 2.3 3.7 2.3 3.7h1.4v-1.8s-.1-2.3 2.2-2.3h3.9s2.2 0 2.2-2.1V4.1S16.4 2 11.9 2zm-2 1.2a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4z"
          />
          <path
            fill="#FFD43B"
            d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-1.9H12v-.6h5.4s2.6.3 2.6-3.5c0-3.8-2.3-3.7-2.3-3.7h-1.4v1.8s.1 2.3-2.2 2.3h-3.9s-2.2 0-2.2 2.1v3.2S7.6 22 12.1 22zm2-1.2a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4z"
          />
        </svg>
      );
    case "cpp":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#00599C"
            d="M12 2 3.5 6.9v10.2L12 22l8.5-4.9V6.9L12 2z"
          />
          <path
            fill="#fff"
            d="M11.4 15.2a3.4 3.4 0 1 1 0-6.4c.9 0 1.7.4 2.2 1l-1.2.9a1.8 1.8 0 0 0-1-.3 1.8 1.8 0 1 0 0 3.6c.4 0 .8-.1 1-.3l1.2.9c-.5.4-1.3.6-2.2.6zm3.7-3.8h.8v-.8h.8v.8h.8v.8h-.8v.8h-.8v-.8h-.8v-.8zm3 0h.8v-.8h.8v.8h.8v.8h-.8v.8h-.8v-.8h-.8v-.8z"
          />
        </svg>
      );
    case "c":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path fill="#283593" d="M12 2 3.5 6.9v10.2L12 22l8.5-4.9V6.9L12 2z" />
          <path
            fill="#fff"
            d="M12.2 15.8a3.8 3.8 0 1 1 0-7.6c1.2 0 2.2.5 2.9 1.4l-1.5 1a2 2 0 1 0 0 2.8l1.5 1a3.6 3.6 0 0 1-2.9 1.4z"
          />
        </svg>
      );
    case "java":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#F89820"
            d="M10.5 3.2c1.2 1.4-2.1 2.5-1.1 4.2.7 1.1 2.7 1.6 1.5 3.2 2.2-1.2 1.2-2.7.2-3.8-1-1 1.6-2.1-.6-3.6zm3.6 1.3c.9 1.1-1.6 1.9-.8 3.2.5.8 2 1.2 1.1 2.4 1.6-.9.9-2.1.1-2.9-.7-.8 1.2-1.6-.4-2.7z"
          />
          <path
            fill="#5382A1"
            d="M6.5 12.5h9.2v2.4a4.6 4.6 0 0 1-9.2 0v-2.4zm9.2.6h1.6a1.7 1.7 0 0 1 0 3.4h-1.6v-3.4zM5.5 19.6h11.5v1.4H5.5v-1.4z"
          />
        </svg>
      );
    case "react":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#38BDF8" />
          <ellipse cx="12" cy="12" rx="9" ry="3.6" fill="none" stroke="#38BDF8" strokeWidth="1.4" />
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="3.6"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.4"
            transform="rotate(60 12 12)"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="3.6"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.4"
            transform="rotate(120 12 12)"
          />
        </svg>
      );
    case "typescript":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="#3178C6" />
          <path
            fill="#fff"
            d="M6.8 11.4h5v1.5h-1.7v5.6H8.4v-5.6H6.8v-1.5zm6.4 5.5c.6.4 1.3.6 2 .6.8 0 1.2-.3 1.2-.8 0-.4-.3-.6-1.2-.9-1.4-.4-2.1-1.1-2.1-2.2 0-1.3 1-2.3 2.7-2.3.9 0 1.6.2 2.1.5l-.5 1.4a3 3 0 0 0-1.5-.4c-.7 0-1.1.3-1.1.7 0 .4.4.6 1.3 1 1.4.4 2 1.1 2 2.2 0 1.4-1.1 2.4-2.9 2.4-.9 0-1.8-.3-2.4-.7l.4-1.5z"
          />
        </svg>
      );
    case "nodejs":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path fill="#5FA04E" d="M12 2.2 3.8 7v10L12 21.8l8.2-4.8V7L12 2.2z" />
          <text
            x="12"
            y="14.5"
            textAnchor="middle"
            fill="#fff"
            fontSize="7.5"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            JS
          </text>
        </svg>
      );
    case "tailwind":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#38BDF8"
            d="M12 6.5c-2.6 0-4.2 1.3-4.9 3.9 1-1.3 2.2-1.8 3.5-1.5.7.2 1.3.7 1.9 1.3 1 1 2.1 2.1 4.5 2.1 2.6 0 4.2-1.3 4.9-3.9-1 1.3-2.2 1.8-3.5 1.5-.7-.2-1.3-.7-1.9-1.3-1-1-2.1-2.1-4.5-2.1zM7 12.6c-2.6 0-4.2 1.3-4.9 3.9 1-1.3 2.2-1.8 3.5-1.5.7.2 1.3.7 1.9 1.3 1 1 2.1 2.1 4.5 2.1 2.6 0 4.2-1.3 4.9-3.9-1 1.3-2.2 1.8-3.5 1.5-.7-.2-1.3-.7-1.9-1.3-1-1-2.1-2.1-4.5-2.1z"
          />
        </svg>
      );
    case "git":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#F05032"
            d="M21.4 11.1 12.9 2.6a1.3 1.3 0 0 0-1.8 0L9.3 4.4l2.2 2.2a1.6 1.6 0 0 1 2 2l2.1 2.1a1.6 1.6 0 1 1-.9.9l-2-2v5.1a1.6 1.6 0 1 1-1.3 0V9.5a1.6 1.6 0 0 1-.9-2.1L8.4 5.3l-5.8 5.8a1.3 1.3 0 0 0 0 1.8l8.5 8.5a1.3 1.3 0 0 0 1.8 0l8.5-8.5a1.3 1.3 0 0 0 0-1.8z"
          />
        </svg>
      );
    case "docker":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#2496ED"
            d="M13 6h2.2v2H13V6zm-3 0h2.2v2H10V6zm-3 0h2.2v2H7V6zm0 2.6h2.2v2H7v-2zm3 0h2.2v2H10v-2zm3 0h2.2v2H13v-2zm3 0h2.2v2H16v-2zm-6-5.2h2.2v2H10V3.4zM21.8 12c-.5-.4-1.5-.5-2.2-.3-.2-1-.9-1.7-1-1.8l-.3-.3-.3.3c-.4.5-.6 1.3-.5 2.1H2.8c-.4 3.8 1.6 7 6.8 7 4.9 0 8.5-2.2 10.2-6.1.7 0 2 .1 2.7-1.1l.1-.2-.8-.6z"
          />
        </svg>
      );
    case "database":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <ellipse cx="12" cy="6.2" rx="7.2" ry="2.7" fill="#10B981" />
          <path
            fill="#059669"
            d="M4.8 6.2v4.3c0 1.5 3.2 2.7 7.2 2.7s7.2-1.2 7.2-2.7V6.2c0 1.5-3.2 2.7-7.2 2.7S4.8 7.7 4.8 6.2z"
          />
          <path
            fill="#047857"
            d="M4.8 11.4v4.4c0 1.5 3.2 2.7 7.2 2.7s7.2-1.2 7.2-2.7v-4.4c0 1.5-3.2 2.7-7.2 2.7s-7.2-1.2-7.2-2.7z"
          />
          <path
            fill="#34D399"
            d="M12 16.2c2.1-1.3 2.8-3 2.8-4.3 0-1.6-1.3-2.9-2.8-3.8-1.5.9-2.8 2.2-2.8 3.8 0 1.3.7 3 2.8 4.3z"
            opacity="0.88"
          />
        </svg>
      );
    case "linux":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="2.5" y="3.5" width="19" height="17" rx="3.5" fill="#111827" />
          <path
            fill="#FBBF24"
            d="m6.5 9.2 3.8 2.8-3.8 2.8v-1.7l1.8-1.1-1.8-1.1V9.2z"
          />
          <rect x="11.2" y="13.7" width="6.2" height="1.6" rx="0.8" fill="#34D399" />
        </svg>
      );
    case "security":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#7C3AED"
            d="M12 2.3 4.5 5.6v5.7c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.6L12 2.3z"
          />
          <path
            fill="#EDE9FE"
            d="M12 8.2a2.2 2.2 0 0 0-2.2 2.2v1.1h-.4a.8.8 0 0 0-.8.8v3.6a.8.8 0 0 0 .8.8h5.2a.8.8 0 0 0 .8-.8v-3.6a.8.8 0 0 0-.8-.8h-.4v-1.1A2.2 2.2 0 0 0 12 8.2zm-1 2.2a1 1 0 0 1 2 0v1.1h-2v-1.1z"
          />
        </svg>
      );
    case "aiml":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="6" cy="7" r="2.1" fill="#38BDF8" />
          <circle cx="6" cy="17" r="2.1" fill="#38BDF8" />
          <circle cx="12" cy="12" r="2.4" fill="#2563EB" />
          <circle cx="18" cy="7" r="2.1" fill="#818CF8" />
          <circle cx="18" cy="17" r="2.1" fill="#818CF8" />
          <path
            stroke="#60A5FA"
            strokeWidth="1.5"
            strokeLinecap="round"
            d="M7.8 8.2 10.2 10.5M7.8 15.8l2.4-2.3M13.8 10.5l2.4-2.3M13.8 13.5l2.4 2.3"
          />
        </svg>
      );
    case "data":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="4" y="13" width="3.4" height="7" rx="1.2" fill="#06B6D4" />
          <rect x="10.3" y="8.5" width="3.4" height="11.5" rx="1.2" fill="#0284C7" />
          <rect x="16.6" y="4" width="3.4" height="16" rx="1.2" fill="#6366F1" />
        </svg>
      );
    case "llm":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4.5" fill="#4F46E5" />
          <path
            fill="#fff"
            d="M12 6.2 13.4 10l3.8 1.4-3.8 1.4-1.4 3.8-1.4-3.8-3.8-1.4 3.8-1.4L12 6.2z"
          />
        </svg>
      );
    case "dsa":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="5.5" r="2.4" fill="#F59E0B" />
          <circle cx="6.5" cy="17" r="2.3" fill="#FBBF24" />
          <circle cx="17.5" cy="17" r="2.3" fill="#F97316" />
          <path
            stroke="#F59E0B"
            strokeWidth="1.7"
            strokeLinecap="round"
            d="M10.7 7.6 7.6 14.8M13.3 7.6l3.1 7.2M8.8 17h6.4"
          />
        </svg>
      );
    case "system":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="3.5" y="4" width="7" height="5.5" rx="1.5" fill="#0EA5E9" />
          <rect x="13.5" y="4" width="7" height="5.5" rx="1.5" fill="#3B82F6" />
          <rect x="8.5" y="14.5" width="7" height="5.5" rx="1.5" fill="#6366F1" />
          <path
            stroke="#38BDF8"
            strokeWidth="1.5"
            d="M7 9.5v2.5h10V9.5M12 12v2.5"
          />
        </svg>
      );
    case "api":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="#0D9488" />
          <path
            stroke="#fff"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7.5 9.5 5.2 12l2.3 2.5M16.5 9.5l2.3 2.5-2.3 2.5M13.3 8.5l-2.6 7"
          />
        </svg>
      );
    default:
      return <Sparkles className="w-4 h-4 text-blue-400" />;
  }
}

export function SkillIconBadge({
  skill,
  size = "md",
}: {
  skill: SkillItem;
  size?: "sm" | "md";
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const iconKey = resolveSkillIconKey(skill);

  const boxClass =
    size === "sm"
      ? "w-7 h-7 rounded-lg"
      : "w-9 h-9 rounded-xl";

  const accentBg =
    skill.category === "AI & Data"
      ? "bg-blue-500/12 border-blue-400/25"
      : skill.category === "DSA & Core"
        ? "bg-amber-500/12 border-amber-400/25"
        : skill.category === "Full-Stack"
          ? "bg-emerald-500/12 border-emerald-400/25"
          : "bg-violet-500/12 border-violet-400/25";

  return (
    <span
      className={`${boxClass} ${accentBg} border flex items-center justify-center shrink-0 overflow-hidden shadow-sm`}
    >
      {skill.iconUrl && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={skill.iconUrl}
          loading="lazy" decoding="async" width={20} height={20}
          alt={`${skill.name} icon`}
          onError={() => setImgFailed(true)}
          className="w-5 h-5 object-contain"
        />
      ) : (
        <OfficialTechSvg iconKey={iconKey} />
      )}
    </span>
  );
}

// Re-export subtle icons referenced across components
export { Cpu, Globe, Lock, Palette };
