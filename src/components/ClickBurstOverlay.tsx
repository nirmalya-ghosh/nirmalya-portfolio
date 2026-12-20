"use client";

import React, { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { usePortfolio } from "./PortfolioProvider";

interface Burst {
  id: number;
  x: number;
  y: number;
}

const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function ClickBurstOverlay() {
  const { reducedMotion, theme } = usePortfolio();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 28, restDelta: 0.001 });

  return (
    <>
      {/* Top Scroll-Linked Liquid Light Progress Bar */}
      <motion.div
        style={{ scaleX: reducedMotion ? scrollYProgress : scaleX, transformOrigin: "0% 50%" }}
        className="fixed top-0 left-0 right-0 h-[2.5px] z-[105] bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 pointer-events-none shadow-[0_0_12px_rgba(37,99,235,0.45)]"
      />

      {/* Instant GPU-Accelerated Click/Tap Shockwave Ring & Micro-Droplets */}
      {!reducedMotion && <Bursts isLight={theme === "light"} />}
    </>
  );
}

function Bursts({ isLight }: { isLight: boolean }) {
  const [bursts, setBursts] = useState<Burst[]>([]);
  useEffect(() => {
    let nextId = 0;
    const onDown = ({ clientX, clientY }: PointerEvent) => {
      const burst = { id: ++nextId, x: clientX, y: clientY };
      setBursts((prev) => [...prev.slice(-4), burst]);
    };
    window.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, []);

  if (!bursts.length) return null;
  return (
    <div className="fixed inset-0 z-[108] pointer-events-none overflow-hidden">
      {bursts.map((b) => (
        <div key={b.id} style={{ left: b.x, top: b.y }} className="absolute">
          <div
            onAnimationEnd={() => setBursts((prev) => prev.filter((item) => item.id !== b.id))}
            className={`click-ring-anim absolute left-0 top-0 w-24 h-24 rounded-full border-2 ${
              isLight
                ? "border-blue-600/65 shadow-[0_0_22px_rgba(37,99,235,0.28)]"
                : "border-sky-300/80 shadow-[0_0_24px_rgba(56,189,248,0.55)]"
            }`}
          />
          <div
            className="click-flash-anim absolute left-0 top-0 w-14 h-14 rounded-full"
            style={{
              background: isLight
                ? "radial-gradient(circle, rgba(37,99,235,0.28) 0%, rgba(56,189,248,0.16) 45%, transparent 75%)"
                : "radial-gradient(circle, rgba(255,255,255,0.65) 0%, rgba(56,189,248,0.3) 45%, transparent 75%)",
            }}
          />
          {ANGLES.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const dist = 38;
            return (
              <span
                key={deg}
                style={
                  {
                    "--dx": `${Math.cos(rad) * dist}px`,
                    "--dy": `${Math.sin(rad) * dist}px`,
                  } as React.CSSProperties
                }
                className={`click-droplet-anim absolute left-0 top-0 w-2 h-2 rounded-full ${
                  isLight
                    ? "bg-blue-600/85 shadow-[0_0_10px_rgba(37,99,235,0.55)]"
                    : "bg-sky-300 shadow-[0_0_10px_rgba(125,211,252,0.95)]"
                }`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
