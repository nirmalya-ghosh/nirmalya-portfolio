"use client";

import React, { useRef, useEffect } from "react";
import { usePortfolio } from "./PortfolioProvider";

interface LiquidCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tilt?: boolean;
}

export function LiquidCard({
  children,
  className = "",
  tilt = true,
  onMouseMove,
  onMouseLeave,
  ...rest
}: LiquidCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { reducedMotion, isTouchDevice } = usePortfolio();
  const frame = useRef(0);
  const point = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const el = ref.current;
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      if (tilt) el?.style.removeProperty("transform");
    };
  }, [tilt, reducedMotion, isTouchDevice]);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseMove?.(e);
    if (isTouchDevice || reducedMotion) return;
    point.current = { x: e.clientX, y: e.clientY };
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = point.current.x - rect.left;
      const y = point.current.y - rect.top;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);

      if (tilt) {
        const angle = el.hasAttribute("data-project") ? 4 : 2.5;
        const rx = ((y - rect.height / 2) / (rect.height / 2)) * -angle;
        const ry = ((x - rect.width / 2) / (rect.width / 2)) * angle;
        el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
    });
  };

  const handleLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (tilt) ref.current?.style.removeProperty("transform");
    onMouseLeave?.(e);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`liquid-glass rounded-3xl ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
