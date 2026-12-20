"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { usePortfolio } from "./PortfolioProvider";

type CursorMode = "default" | "interactive" | "text";

export function MagneticCursor() {
  const { reducedMotion, theme } = usePortfolio();
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hoverType, setHoverType] = useState<CursorMode>("default");

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const ringX = useSpring(rawX, { stiffness: 280, damping: 26, mass: 0.5 });
  const ringY = useSpring(rawY, { stiffness: 280, damping: 26, mass: 0.5 });

  useEffect(() => {
    if (reducedMotion || window.matchMedia("(pointer: coarse)").matches) return;

    let tracked: EventTarget | null = null;
    const move = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      if (e.target === tracked) return;
      if (!tracked) setVisible(true);
      tracked = e.target;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const tag = target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable) {
        setHoverType("text");
      } else if (target.closest("a, button, [role='button'], select, label")) {
        setHoverType("interactive");
      } else {
        setHoverType("default");
      }
    };

    const down = () => setPressed(true);
    const up = () => setPressed(false);
    const leave = () => {
      tracked = null;
      setVisible(false);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("mouseleave", leave);

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("mouseleave", leave);
    };
  }, [rawX, rawY, reducedMotion]);

  if (!visible || reducedMotion) return null;

  const ringBorder = theme === "dark" ? "border-sky-300/45" : "border-blue-600/45";
  const dotBg = theme === "dark" ? "bg-white" : "bg-blue-600";

  return (
    <>
      {/* Instant precision inner dot */}
      {hoverType !== "text" && (
        <motion.div
          style={{ x: rawX, y: rawY }}
          animate={{ scale: pressed ? 0.65 : hoverType === "interactive" ? 0.8 : 1 }}
          transition={{ duration: 0.12 }}
          className={`pointer-events-none fixed top-0 left-0 z-[112] -translate-x-1/2 -translate-y-1/2 hidden md:block w-1.5 h-1.5 rounded-full ${dotBg} shadow-sm`}
        />
      )}

      {/* Smooth spring-damped outer optical reticle */}
      <motion.div
        style={{ x: ringX, y: ringY }}
        className="pointer-events-none fixed top-0 left-0 z-[111] -translate-x-1/2 -translate-y-1/2 hidden md:block"
      >
        {hoverType === "text" ? (
          <div className="w-0.5 h-5 rounded-full bg-blue-500/80" />
        ) : (
          <motion.div
            animate={{
              scale: (hoverType === "interactive" ? 38 / 26 : 1) * (pressed ? 0.8 : 1),
            }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className={`size-[26px] rounded-full border ${ringBorder} ${
              hoverType === "interactive" ? "bg-blue-500/12" : "bg-transparent"
            } backdrop-blur-[2px]`}
          />
        )}
      </motion.div>
    </>
  );
}
