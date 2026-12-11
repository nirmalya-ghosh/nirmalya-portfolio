"use client";

import React, { useRef, useState } from "react";
import { usePortfolio } from "./PortfolioProvider";

interface LiquidCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tilt?: boolean;
  cursorHint?: string;
}

export function LiquidCard({
  children,
  className = "",
  tilt = true,
  cursorHint,
  onMouseMove,
  onMouseLeave,
  ...rest
}: LiquidCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { reducedMotion, isTouchDevice, setCursorLabel } = usePortfolio();
  const [transform, setTransform] = useState<string>("");

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isTouchDevice) return;
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);

      if (tilt && !reducedMotion) {
        const rx = ((y - rect.height / 2) / (rect.height / 2)) * -4.5;
        const ry = ((x - rect.width / 2) / (rect.width / 2)) * 4.5;
        setTransform(`perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`);
      }
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tilt) setTransform("");
    if (cursorHint) setCursorLabel(null);
    onMouseLeave?.(e);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => cursorHint && setCursorLabel(cursorHint)}
      onMouseLeave={handleLeave}
      style={
        tilt && transform
          ? { transform, transition: "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)" }
          : undefined
      }
      className={`liquid-glass rounded-3xl ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
