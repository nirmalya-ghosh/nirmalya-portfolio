"use client";

import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";

const IST_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

/**
 * Displays a live updating Indian Standard Time (IST / UTC+05:30) clock
 * styled as a matching frosted glass status pill without SSR date hydration mismatch.
 */
export function LiveIstClock({ compact = false }: { compact?: boolean }) {
  const { theme } = usePortfolio();
  const [istTime, setIstTime] = useState<string>("--:--:--");

  useEffect(() => {
    const updateClock = () => {
      setIstTime(IST_FORMATTER.format(new Date()).toUpperCase());
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      title="Indian Standard Time (UTC+05:30) · Bhubaneswar, India"
      aria-label={`Live IST time: ${istTime}`}
      className="inline-flex items-center gap-2 liquid-glass-droplet px-3.5 py-1.5 rounded-full text-xs font-medium tabular-nums whitespace-nowrap"
    >
      <Clock
        className={`w-3.5 h-3.5 shrink-0 ${
          theme === "light" ? "text-blue-700" : "text-sky-400"
        }`}
      />
      <span>{istTime}</span>
      <span className="text-[10px] font-semibold tracking-wider opacity-65">IST</span>
      {!compact && (
        <span className="hidden sm:inline text-[11px] opacity-60">· India</span>
      )}
    </div>
  );
}
