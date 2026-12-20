"use client";

import { PortfolioImage } from "./PortfolioImage";
import React, { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { usePortfolio } from "./PortfolioProvider";
import "./portrait-motion.css";

export function HeroPortraitShowcase() {
  const { content, reducedMotion } = usePortfolio();
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      frame.toggleAttribute("data-orbit-paused", !entry.isIntersecting);
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 22 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);

  const lightX = useTransform(smoothX, [-.5,.5], ["-22%","22%"]);
  const lightY = useTransform(smoothY, [-.5,.5], ["-12%","12%"]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType === "touch") return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const nameParts = (content.fullName || "Nirmalya Ghosh").trim().split(/\s+/);
  const displayFirst = nameParts[0] || "Nirmalya";
  const displayRest = nameParts.slice(1).join(" ") || "Ghosh";

  return (
    <div className="w-full flex flex-col items-center">
      <motion.div
        ref={frameRef}
        onPointerDown={handlePointerMove}
        onPointerMove={handlePointerMove}
        onPointerCancel={handlePointerLeave}
        onPointerUp={e => { if (e.pointerType === "touch") handlePointerLeave(); }}
        onPointerLeave={handlePointerLeave}
        style={{ perspective: 950 }}
        className="relative group mx-auto w-full max-w-[360px] sm:max-w-[400px] md:max-w-[430px] flex items-center justify-center py-2 overflow-visible"
      >
        <motion.div
          className="portrait-stage w-full"
          style={{ rotateX: reducedMotion ? 0 : rotateX, rotateY: reducedMotion ? 0 : rotateY }}
        >
          <motion.div aria-hidden className="portrait-light" style={{
            x: reducedMotion ? 0 : lightX, y: reducedMotion ? 0 : lightY, z: -85
          }} />
          <div aria-hidden className="portrait-orbits portrait-depth">
            <div className="portrait-ring" />
            <div className="portrait-ring inner" />
          </div>

          <div aria-hidden className="portrait-orbit">
            <div className="portrait-orbit-arm">
              <div className="portrait-satellite" />
            </div>
          </div>

          <div
            className="portrait-plane relative w-full flex justify-center pt-5 sm:pt-6"
            style={{
              maskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
            }}
          >
            <PortfolioImage
              src="/nirmalya-cutout.png"
              alt={`${content.fullName} portrait`}
              sizes="(max-width: 388px) calc(100vw - 28px), (max-width: 639px) 360px, (max-width: 767px) 400px, (max-width: 1023px) 41vw, 430px"
              loading="eager"
              fetchPriority="high"
              className="w-full h-auto max-h-[320px] sm:max-h-[400px] md:max-h-[440px] object-contain select-none drop-shadow-[0_22px_32px_rgba(15,23,42,0.28)]"
            />
          </div>
        </motion.div>
      </motion.div>

      {/* Mobile Centered Editorial Name Slightly Below Portrait */}
      <div className="mt-1 text-center select-none px-2 md:hidden">
        <div className="text-[clamp(2.5rem,13vw,3.45rem)] [overflow-wrap:anywhere] font-extrabold tracking-tight leading-[0.96]">
          {displayFirst}
        </div>
        <div className="editorial-serif text-[clamp(2.6rem,13.5vw,3.6rem)] [overflow-wrap:anywhere] leading-[1.02] -mt-0.5">
          <span className="editorial-accent pr-0.5">{displayRest}</span>
          <span className="text-blue-600 dark:text-sky-400">.</span>
        </div>
      </div>
    </div>
  );
}
