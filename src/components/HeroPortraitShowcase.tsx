"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { usePortfolio } from "./PortfolioProvider";

export function HeroPortraitShowcase({
  mobilePoster = false,
}: {
  mobilePoster?: boolean;
}) {
  const { content } = usePortfolio();
  const frameRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 22 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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
  const firstName = (nameParts[0] || "Nirmalya").toUpperCase();
  const displayFirst = nameParts[0] || "Nirmalya";
  const displayRest = nameParts.slice(1).join(" ") || "Ghosh";

  return (
    <div className="w-full flex flex-col items-center">
      <motion.div
        ref={frameRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{
          perspective: 1100,
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="relative group mx-auto w-full max-w-[360px] sm:max-w-[400px] md:max-w-[430px] flex items-center justify-center py-2 overflow-visible"
      >
        {/* Ambient Breathing Aurora Halo Behind Cutout */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.08, 1], opacity: [0.55, 0.85, 0.55] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-sky-400/35 via-blue-500/25 to-indigo-400/30 blur-3xl"
        />

        {/* Oversized Editorial Watermark Name Behind Cutout */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1 sm:top-2 z-[5] flex justify-center overflow-hidden select-none"
        >
          <span className="text-[4.5rem] sm:text-[5.5rem] font-black uppercase tracking-tighter leading-none text-blue-950/[0.09] dark:text-white/[0.11] whitespace-nowrap">
            {firstName}
          </span>
        </div>

        {/* Subtle Rotating Orbital Rings Behind Cutout */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
            className="w-[260px] h-[260px] sm:w-[320px] sm:h-[320px] rounded-full border border-dashed border-blue-400/40"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 52, repeat: Infinity, ease: "linear" }}
            className="absolute w-[310px] h-[310px] sm:w-[375px] sm:h-[375px] rounded-full border border-sky-400/25"
          />
        </div>

        {/* Freeform Transparent Cutout Portrait (No Box, Soft Bottom Fade) */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-10 w-full flex justify-center pt-5 sm:pt-6"
          style={{
            maskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/nirmalya-cutout.png"
            alt={`${content.fullName} portrait`}
            className="w-full h-auto max-h-[320px] sm:max-h-[400px] md:max-h-[440px] object-contain select-none transition-transform duration-500 ease-out group-hover:scale-[1.03] drop-shadow-[0_22px_32px_rgba(15,23,42,0.28)]"
          />
        </motion.div>
      </motion.div>

      {/* Mobile Centered Editorial Name Slightly Below Portrait */}
      {mobilePoster && (
        <div className="mt-1 text-center select-none px-2">
          <div className="text-[3.1rem] min-[390px]:text-[3.45rem] font-extrabold tracking-tight leading-[0.96]">
            {displayFirst}
          </div>
          <div className="editorial-serif text-[3.2rem] min-[390px]:text-[3.6rem] leading-[1.02] -mt-0.5">
            <span className="editorial-accent pr-0.5">{displayRest}</span>
            <span className="text-blue-600 dark:text-sky-400">.</span>
          </div>
        </div>
      )}
    </div>
  );
}
