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
uniform vec2 u_velocity;
uniform float u_isDark;
uniform float u_pulse;
uniform highp sampler2D u_noise;
uniform vec3 u_ripples[3];

// Fetch all four corners together. Interpolate in high precision so small
// changes in height don't turn into sparkling steps in the highlights.
float noise(vec2 p) {
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (6.0 * f - 15.0) + 10.0);
  vec4 corners = texture2D(u_noise, (floor(p) + 128.5) / 256.0);
  vec2 rows = mix(corners.xz, corners.yw, u.x);
  return mix(rows.x, rows.y, u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 1.95;
    a *= 0.46;
  }
  return v * 1.06;
}

// Add slopes before lighting, so crossing waves can reinforce or cancel.
vec2 surface(vec2 uv, out vec2 slope) {
  vec2 aspect = u_resolution / min(u_resolution.x, u_resolution.y);
  vec2 p = uv * aspect;

  // The moving pointer pushes a bow wave ahead and leaves a softer wake.
  vec2 d = (uv - u_mouse) * aspect;
  vec2 velocity = u_velocity * aspect;
  vec2 flow = velocity * inversesqrt(1.0 + dot(velocity, velocity));
  float radius = sqrt(dot(d, d) + 0.004);
  float bow = dot(d / radius, flow);
  float wake = exp(-radius * 7.0) * (0.7 + 0.3 * bow);
  slope = wake * (flow * 0.19 + d / radius * (0.09 + u_pulse * 0.22));
  p -= wake * (flow * 0.055 + vec2(-d.y, d.x) * 0.12);

  for (int i = 0; i < 3; i++) {
    float age = u_ripples[i].z;
    if (age < 0.0) continue;
    vec2 offset = (uv - u_ripples[i].xy) * aspect;
    float r = sqrt(dot(offset, offset) + 0.00012);
    // Longer waves lead the packet. Short trailing waves dissipate first.
    float x = r - age * 0.54;
    float width = 0.058 + age * 0.065;
    float envelope = exp(-x * x / (width * width));
    float phase = x * (72.0 - 75.0 * x) - 5.0 * age;
    float decay = smoothstep(0.0, 0.085, age) * (1.0 - smoothstep(0.55, 2.25, age));
    float wave = sin(phase) * envelope * decay * inversesqrt(1.0 + 5.0 * r);
    slope += (offset / r) * (0.36 * wave);
  }
  // Refract the folds through the same slopes that catch the light.
  return (p + slope * 0.026) * 1.55;
}

float liquidHeight(vec2 p, float t) {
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
  vec2 slope;
  vec2 p = surface(uv, slope);
  float h = liquidHeight(p, u_time);

  // Reuse neighbouring fragments for lighting instead of evaluating the
  // entire folded surface three times per pixel on each frame.
#ifdef HAS_DERIVATIVES
  float hx = dFdx(h) * u_resolution.x * 0.004;
  float hy = dFdy(h) * u_resolution.y * 0.004;
#else
  vec2 stepSize = 0.004 * 1.55 * u_resolution / min(u_resolution.x, u_resolution.y);
  float hx = liquidHeight(p + vec2(stepSize.x, 0.0), u_time) - h;
  float hy = liquidHeight(p + vec2(0.0, stepSize.y), u_time) - h;
#endif
  vec3 normal = normalize(vec3(-vec2(hx, hy) * 5.5 - slope * 0.45, 0.45));

  vec3 lightDir = normalize(vec3(-0.4, 0.7, 0.8));
  float diff = max(dot(normal, lightDir), 0.0);
  float spec = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 26.0);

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
  gl_FragColor = vec4(finalColor - vec3(0.21, 0.26, 0.32) * dot(slope, lightDir.xy), 1.0);
}
`;

export function InteractiveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme, reducedMotion } = usePortfolio();
  const dark = useRef(theme === "dark");
  const redraw = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    dark.current = theme === "dark";
    redraw.current?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let background: ReturnType<typeof createBackground>;
    // Let the first paint and above-the-fold content go first.
    const init = () => {
      background = createBackground(canvas, reducedMotion, () => dark.current);
      redraw.current = background?.redraw;
    };
    const idle = typeof window.requestIdleCallback === "function";
    const task = idle ? window.requestIdleCallback(init, { timeout: 350 }) : window.setTimeout(init, 50);
    return () => {
      if (idle) window.cancelIdleCallback(task);
      else window.clearTimeout(task);
      redraw.current = undefined;
      background?.dispose();
    };
  }, [reducedMotion]);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(130deg,#07102a,#163b79,#081431)"
            : "linear-gradient(130deg,#8cbcf3,#cbdcfd,#90bdf6)",
      }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" style={{ opacity: 0 }} aria-hidden="true" />
    </div>
  );
}

function createBackground(canvas: HTMLCanvasElement, reducedMotion: boolean, isDark: () => boolean) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  if (!gl) return;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };

  const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
  const derivatives = gl.getExtension("OES_standard_derivatives");
  const prefix = derivatives ? "#extension GL_OES_standard_derivatives : enable\n#define HAS_DERIVATIVES\n" : "";
  const fs = compile(gl.FRAGMENT_SHADER, prefix + FRAGMENT_SHADER);
  if (!vs || !fs) return;

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "u_resolution");
  const uTime = gl.getUniformLocation(program, "u_time");
  const uMouse = gl.getUniformLocation(program, "u_mouse");
  const uIsDark = gl.getUniformLocation(program, "u_isDark");
  const uVelocity = gl.getUniformLocation(program, "u_velocity");
  const uPulse = gl.getUniformLocation(program, "u_pulse");
  const uRipples = gl.getUniformLocation(program, "u_ripples[0]");

  // Repeat a power-of-two texture instead of hashing each corner per pixel.
  const noise = gl.createTexture();
  const lattice = new Uint8Array(256 * 256);
  for (let i = 0; i < lattice.length; i++) {
    const x = (i % 256) - 128;
    const y = Math.floor(i / 256) - 128;
    const hash = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    lattice[i] = Math.round((hash - Math.floor(hash)) * 255);
  }
  const corners = new Uint8Array(lattice.length * 4);
  for (let i = 0; i < lattice.length; i++) {
    const right = i % 256 === 255 ? i - 255 : i + 1;
    corners[4 * i] = lattice[i];
    corners[4 * i + 1] = lattice[right];
    corners[4 * i + 2] = lattice[(i + 256) % lattice.length];
    corners[4 * i + 3] = lattice[(right + 256) % lattice.length];
  }
  gl.bindTexture(gl.TEXTURE_2D, noise);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, corners);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  // The soft backdrop scales independently of text, photos and other sharp UI.
  // Limit fragment work even on very large or high-density displays.
  const resize = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pixels = w < 768 ? 210_000 : 360_000;
    const scale = Math.min(1, Math.sqrt(pixels / (w * h)));
    const width = Math.round(w * scale);
    const height = Math.round(h * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
  };

  let rafId = 0;
  let lastDraw = 0;
  let time = reducedMotion ? 2.4 : 0;
  let pulse = 0;
  let impulse = 0;
  let vx = 0, vy = 0;
  let u = 0.5, v = 0.5, targetU = 0.5, targetV = 0.5;
  const ripples = new Float32Array(9).fill(-1);
  let nextRipple = 0;
  let resizePending = true;

  const render = (now: number) => {
    if (document.hidden) return;
    if (!reducedMotion) rafId = requestAnimationFrame(render);
    if (resizePending) {
      resize();
      resizePending = false;
    }
    // Keep the same cadence through scroll and pointer input. Bound a single
    // step so long tasks and tab switches can't skip across the surface.
    const dt = lastDraw ? Math.min((now - lastDraw) * 0.001, 0.05) : 0;
    if (!reducedMotion) time += dt * 0.72;
    const ease = 1 - Math.exp(-10 * dt);
    const follow = 1 - Math.exp(-12 * dt);
    vx += (10 * (targetU - u) - vx) * follow;
    vy += (10 * (targetV - v) - vy) * follow;
    u += (targetU - u) * ease;
    v += (targetV - v) * ease;
    impulse *= Math.exp(-4 * dt);
    pulse += (impulse - pulse) * (1 - Math.exp(-16 * dt));
    for (let i = 2; i < ripples.length; i += 3) {
      if (ripples[i] < 0) continue;
      ripples[i] += dt;
      if (ripples[i] >= 2.25) ripples[i] = -1;
    }
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, time);
    gl.uniform2f(uMouse, u, v);
    gl.uniform2f(uVelocity, vx, vy);
    gl.uniform1f(uIsDark, isDark() ? 1 : 0);
    gl.uniform1f(uPulse, pulse);
    gl.uniform3fv(uRipples, ripples);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (!lastDraw) canvas.style.opacity = "1";
    lastDraw = now;
  };

  const redraw = () => {
    if (!reducedMotion) return;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(render);
  };
  const onResize = () => {
    resizePending = true;
    redraw();
  };
  const onVisibility = () => {
    cancelAnimationFrame(rafId);
    lastDraw = 0;
    if (!document.hidden) rafId = requestAnimationFrame(render);
  };
  const onKey = () => {
    impulse = 1;
  };
  const onMove = (e: PointerEvent) => {
    targetU = e.clientX / Math.max(1, window.innerWidth);
    targetV = 1 - e.clientY / Math.max(1, window.innerHeight);
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    onMove(e);
    // A touch has no preceding hover path across the screen.
    if (e.pointerType === "touch") {
      u = targetU;
      v = targetV;
      vx = vy = 0;
    }
    ripples[nextRipple] = targetU;
    ripples[nextRipple + 1] = targetV;
    ripples[nextRipple + 2] = 0;
    nextRipple = (nextRipple + 3) % ripples.length;
  };

  onVisibility();
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", onResize);
  if (!reducedMotion) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    window.addEventListener("keydown", onKey);
  }

  return {
    redraw,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey);
      gl.deleteTexture(noise);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
