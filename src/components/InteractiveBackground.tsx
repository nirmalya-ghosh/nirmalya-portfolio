"use client";

import React, { useEffect, useRef } from "react";
import { usePortfolio } from "./PortfolioProvider";

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_isDark;
uniform float u_pulse;
uniform vec2 u_clickPos;
uniform float u_clickAge;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 1.95;
    a *= 0.5;
  }
  return v;
}

float liquidHeight(vec2 uv, float t, vec2 mouseUv) {
  float minDim = max(1.0, min(u_resolution.x, u_resolution.y));
  vec2 aspectNorm = u_resolution.xy / minDim;
  vec2 p = uv * aspectNorm * 1.55;

  // Silky directional cursor wake & gentle swirl
  vec2 diff = uv - mouseUv;
  float dist = length(diff * aspectNorm);
  float wake = exp(-dist * 4.8) * (0.28 + u_pulse * 0.22);
  vec2 swirl = vec2(-diff.y, diff.x);
  p += (normalize(diff + 0.001) * 0.65 + normalize(swirl + 0.001) * 0.55) * wake * 0.24;

  // Expanding liquid shockwave ring at exact click/tap UV
  if (u_clickAge >= 0.0 && u_clickAge < 1.35) {
    float cDist = length((uv - u_clickPos) * aspectNorm);
    float radius = u_clickAge * 0.78;
    float ring = exp(-pow((cDist - radius) * 16.0, 2.0)) * (1.0 - u_clickAge / 1.35);
    p += normalize(uv - u_clickPos + 0.001) * ring * 0.34;
  }

  // Domain-warped silky liquid folds (original full-canvas fluid motion)
  vec2 q = vec2(
    fbm(p + vec2(0.0, t * 0.14)),
    fbm(p + vec2(5.2, 1.3 - t * 0.11))
  );
  vec2 r = vec2(
    fbm(p + 3.2 * q + vec2(1.7, 9.2 + t * 0.09)),
    fbm(p + 3.2 * q + vec2(8.3, 2.8 - t * 0.08))
  );

  return fbm(p + 2.6 * r);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float t = u_time;

  float h = liquidHeight(uv, t, u_mouse);

  // Screen-space normals for glossy liquid highlights
  float eps = 0.004;
  float hx = liquidHeight(uv + vec2(eps, 0.0), t, u_mouse) - h;
  float hy = liquidHeight(uv + vec2(0.0, eps), t, u_mouse) - h;
  vec3 normal = normalize(vec3(-hx * 5.5, -hy * 5.5, 0.45));

  vec3 lightDir = normalize(vec3(-0.4, 0.7, 0.8));
  float diff = max(dot(normal, lightDir), 0.0);
  float spec = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 32.0);

  // Dark mode: original Midnight Slate, Cobalt & Sky Silk liquid palette
  vec3 deepCobalt = vec3(0.022, 0.036, 0.085);
  vec3 royalBlue  = vec3(0.055, 0.13,  0.30);
  vec3 skySilk    = vec3(0.14,  0.34,  0.65);
  vec3 warmCream  = vec3(0.45,  0.50,  0.62);

  float ribbon = smoothstep(0.32, 0.74, h);
  float creamCrest = smoothstep(0.58, 0.88, h);

  vec3 darkFluid = mix(deepCobalt, royalBlue, smoothstep(0.15, 0.62, h));
  darkFluid = mix(darkFluid, skySilk, ribbon * 0.52);
  darkFluid = mix(darkFluid, warmCream, creamCrest * 0.42);
  darkFluid *= (0.76 + 0.32 * diff);
  darkFluid += vec3(0.82, 0.90, 1.0) * spec * 0.18;

  // White / Light mode: Luminous sky-azure, soft periwinkle & pearl-white liquid folds
  vec3 azureTrough    = vec3(0.460, 0.655, 0.935);
  vec3 ceruleanWave   = vec3(0.635, 0.790, 0.975);
  vec3 periwinkleSilk = vec3(0.815, 0.865, 0.990);
  vec3 pearlWhite     = vec3(0.975, 0.988, 1.000);

  vec3 lightFluid = mix(azureTrough, ceruleanWave, smoothstep(0.22, 0.54, h));
  lightFluid = mix(lightFluid, periwinkleSilk, smoothstep(0.42, 0.74, h) * 0.82);
  lightFluid = mix(lightFluid, pearlWhite, smoothstep(0.62, 0.88, h) * 0.86);
  lightFluid *= (0.84 + 0.22 * diff);
  lightFluid += vec3(1.0) * spec * 0.36;
  lightFluid = clamp(lightFluid, 0.0, 1.0);

  vec3 finalColor = mix(lightFluid, darkFluid, u_isDark);
  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export function InteractiveBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme, reducedMotion, lastKeyPulse, lastClick } = usePortfolio();
  const themeRef = useRef(theme);
  const redrawStatic = useRef<(() => void) | null>(null);
  const pulseRef = useRef(0);
  const mouseRef = useRef({ u: 0.5, v: 0.5, tu: 0.5, tv: 0.5 });
  const clickRef = useRef<{ u: number; v: number; start: number } | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    redrawStatic.current?.();
  }, [theme]);

  useEffect(() => {
    pulseRef.current = 1;
  }, [lastKeyPulse]);

  useEffect(() => {
    if (!lastClick) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const u = Math.min(1, Math.max(0, lastClick.x / w));
    const v = Math.min(1, Math.max(0, 1 - lastClick.y / h));
    mouseRef.current.tu = u;
    mouseRef.current.tv = v;
    clickRef.current = {
      u,
      v,
      start: performance.now(),
    };
  }, [lastClick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const uIsDark = gl.getUniformLocation(program, "u_isDark");
    const uPulse = gl.getUniformLocation(program, "u_pulse");
    const uClickPos = gl.getUniformLocation(program, "u_clickPos");
    const uClickAge = gl.getUniformLocation(program, "u_clickAge");

    const getScale = () => {
      const w = window.innerWidth;
      if (w < 640) return Math.min(window.devicePixelRatio || 1, 1.15);
      if (w < 1024) return Math.min(window.devicePixelRatio || 1, 1.25);
      return Math.min(window.devicePixelRatio || 1, 1.5);
    };

    const resize = () => {
      const dpr = getScale();
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      redrawStatic.current?.();
    };

    const updatePointer = (clientX: number, clientY: number) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      mouseRef.current.tu = Math.min(1, Math.max(0, clientX / w));
      mouseRef.current.tv = Math.min(1, Math.max(0, 1 - clientY / h));
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) updatePointer(touch.clientX, touch.clientY);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    const start = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const elapsed = reducedMotion ? 2.4 : (now - start) * 0.001;
      mouseRef.current.u += (mouseRef.current.tu - mouseRef.current.u) * 0.08;
      mouseRef.current.v += (mouseRef.current.tv - mouseRef.current.v) * 0.08;
      pulseRef.current *= 0.93;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uMouse, mouseRef.current.u, mouseRef.current.v);
      gl.uniform1f(uIsDark, themeRef.current === "dark" ? 1.0 : 0.0);
      gl.uniform1f(uPulse, pulseRef.current);

      if (clickRef.current) {
        const age = (now - clickRef.current.start) * 0.001;
        gl.uniform2f(uClickPos, clickRef.current.u, clickRef.current.v);
        gl.uniform1f(uClickAge, age < 1.35 ? age : -1.0);
      } else {
        gl.uniform2f(uClickPos, 0.5, 0.5);
        gl.uniform1f(uClickAge, -1.0);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    if (reducedMotion) {
      redrawStatic.current = () => {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(render);
      };
    }
    rafId = requestAnimationFrame(render);

    return () => {
      redrawStatic.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [reducedMotion]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
