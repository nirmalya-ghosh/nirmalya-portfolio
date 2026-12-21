"use client";

import React, { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { usePortfolio } from "./PortfolioProvider";

interface Burst {
  id: number;
  x: number;
  y: number;
}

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

      {/* A short surface reflection keeps taps visible over opaque cards */}
      {!reducedMotion && <Bursts isLight={theme === "light"} />}
    </>
  );
}

function Bursts({ isLight }: { isLight: boolean }) {
  const [bursts, setBursts] = useState<Burst[]>([]);
  useEffect(() => {
    let nextId = 0;
    const onDown = ({ clientX, clientY, button, target }: PointerEvent) => {
      if (button !== 0 || (target instanceof Element && target.closest("[data-theme-toggle]"))) return;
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
            className="click-ring-anim absolute left-0 top-0 rounded-full"
            style={{ color: isLight ? "rgba(28, 94, 168, .38)" : "rgba(108, 216, 255, .5)" }}
          />
        </div>
      ))}
    </div>
  );
}
