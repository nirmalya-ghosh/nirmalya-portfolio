"use client";

import React from "react";
import { motion } from "framer-motion";
import { usePortfolio } from "./PortfolioProvider";

export type RevealVariant =
  | "spring-pop"
  | "clip-up"
  | "slide-left"
  | "slide-right"
  | "blur-focus";

interface RevealBlockProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  className?: string;
}

export function RevealBlock({
  children,
  variant = "spring-pop",
  delay = 0,
  className = "",
}: RevealBlockProps) {
  const { reducedMotion } = usePortfolio();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const variants = {
    "spring-pop": {
      initial: { opacity: 0, y: 36, scale: 0.94 },
      whileInView: { opacity: 1, y: 0, scale: 1 },
      transition: { type: "spring" as const, stiffness: 240, damping: 22, delay },
    },
    "clip-up": {
      initial: { opacity: 0, y: 24 },
      whileInView: { opacity: 1, y: 0 },
      transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const, delay },
    },
    "slide-left": {
      initial: { opacity: 0, x: "var(--reveal-from-left)", scale: 0.97 },
      whileInView: { opacity: 1, x: 0, scale: 1 },
      transition: { type: "spring" as const, stiffness: 220, damping: 24, delay },
    },
    "slide-right": {
      initial: { opacity: 0, x: "var(--reveal-from-right)", scale: 0.97 },
      whileInView: { opacity: 1, x: 0, scale: 1 },
      transition: { type: "spring" as const, stiffness: 220, damping: 24, delay },
    },
    "blur-focus": {
      initial: { opacity: 0, y: 18, scale: 0.96 },
      whileInView: { opacity: 1, y: 0, scale: 1 },
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const, delay },
    },
  };

  const preset = variants[variant];

  return (
    <motion.div
      initial={preset.initial}
      whileInView={preset.whileInView}
      viewport={{ once: true, amount: "some", margin: "180px 0px" }}
      transition={preset.transition}
      className={`[--reveal-from-left:0px] [--reveal-from-right:0px] lg:[--reveal-from-left:-40px] lg:[--reveal-from-right:40px] ${className}`}
    >
      {children}
    </motion.div>
  );
}
