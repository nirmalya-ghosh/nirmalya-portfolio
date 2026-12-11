"use client";

import React from "react";

export function LiquidGlassFilter() {
  return (
    <svg
      aria-hidden="true"
      className="fixed w-0 h-0 pointer-events-none opacity-0"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <filter id="apple-liquid-refract" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.012"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2.5" result="softNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="softNoise"
            scale="18"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
