"use client";

import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshTransmissionMaterial, Environment, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { usePortfolio } from "./PortfolioProvider";

function NeuralGlassCore({
  keyRotate,
  isDark,
}: {
  keyRotate: { x: number; y: number };
  isDark: boolean;
}) {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (outerRef.current) {
      outerRef.current.rotation.x = THREE.MathUtils.lerp(
        outerRef.current.rotation.x,
        state.pointer.y * 0.45 + keyRotate.x + t * 0.14,
        delta * 3
      );
      outerRef.current.rotation.y = THREE.MathUtils.lerp(
        outerRef.current.rotation.y,
        state.pointer.x * 0.65 + keyRotate.y + t * 0.22,
        delta * 3
      );
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.45;
      innerRef.current.rotation.z += delta * 0.2;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.25;
      ringRef.current.rotation.x = Math.sin(t * 0.5) * 0.25;
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.4} floatIntensity={0.7}>
      <group>
        {/* Outer Apple Liquid Glass Torus Knot */}
        <mesh ref={outerRef} scale={1.18}>
          <torusKnotGeometry args={[0.92, 0.3, 180, 32]} />
          <MeshTransmissionMaterial
            backside
            samples={6}
            resolution={512}
            transmission={0.96}
            roughness={0.08}
            thickness={1.4}
            ior={1.45}
            chromaticAberration={0.08}
            anisotropy={0.25}
            distortion={0.22}
            distortionScale={0.35}
            temporalDistortion={0.15}
            color={isDark ? "#93c5fd" : "#60a5fa"}
          />
        </mesh>

        {/* Inner Neural Lattice */}
        <mesh ref={innerRef} scale={0.62}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={isDark ? "#38bdf8" : "#2563eb"}
            emissive={isDark ? "#2563eb" : "#3b82f6"}
            emissiveIntensity={1.6}
            wireframe
          />
        </mesh>

        {/* Orbiting Pillar Satellites (AI/ML, DSA, Full-Stack, Security) */}
        <group ref={ringRef}>
          {[
            { pos: [2.05, 0, 0] as [number, number, number], color: "#3b82f6" },
            { pos: [-2.05, 0, 0] as [number, number, number], color: "#10b981" },
            { pos: [0, 2.05, 0] as [number, number, number], color: "#818cf8" },
            { pos: [0, -2.05, 0] as [number, number, number], color: "#06b6d4" },
          ].map((sat, idx) => (
            <mesh key={idx} position={sat.pos}>
              <sphereGeometry args={[0.09, 24, 24]} />
              <meshStandardMaterial
                color={sat.color}
                emissive={sat.color}
                emissiveIntensity={1.5}
              />
            </mesh>
          ))}
        </group>
      </group>
    </Float>
  );
}

export function HeroScene3D() {
  const { theme, reducedMotion, setCursorLabel } = usePortfolio();
  const [keyRotate, setKeyRotate] = useState({ x: 0, y: 0 });
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setKeyRotate((p) => ({ ...p, y: p.y - 0.5 }));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setKeyRotate((p) => ({ ...p, y: p.y + 0.5 }));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setKeyRotate((p) => ({ ...p, x: p.x - 0.4 }));
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setKeyRotate((p) => ({ ...p, x: p.x + 0.4 }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focused]);

  if (reducedMotion) {
    return (
      <div className="liquid-glass rounded-3xl h-[360px] md:h-[430px] flex items-center justify-center p-8 text-center">
        <div className="space-y-2">
          <div className="w-28 h-28 mx-auto rounded-full bg-gradient-to-tr from-blue-500/40 via-indigo-500/30 to-emerald-400/30 blur-[1px] border border-white/25" />
          <p className="text-xs tabular-nums uppercase tracking-widest opacity-70">
            Liquid Glass Core (Reduced Motion)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onMouseEnter={() => setCursorLabel("Drag / Arrow Keys 3D")}
      onMouseLeave={() => setCursorLabel(null)}
      className="relative liquid-glass rounded-3xl h-[360px] md:h-[440px] w-full overflow-hidden outline-none focus:ring-2 focus:ring-blue-500/50"
      aria-label="Interactive 3D Liquid Glass Neural Core. Click or focus and use arrow keys to rotate."
    >
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 5.2], fov: 42 }}>
        <ambientLight intensity={theme === "dark" ? 0.65 : 1.1} />
        <directionalLight position={[5, 6, 5]} intensity={2} color="#ffffff" />
        <pointLight position={[-4, -3, 3]} intensity={1.4} color="#3b82f6" />
        <NeuralGlassCore keyRotate={keyRotate} isDark={theme === "dark"} />
        <Environment preset={theme === "dark" ? "night" : "city"} />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
      </Canvas>

      {/* Floating 3D HUD overlay */}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] tabular-nums">
        <span className="liquid-pill px-3 py-1 rounded-full opacity-90">
          WebGL · Refractive Glass Core
        </span>
        <span className="liquid-pill px-3 py-1 rounded-full opacity-80 hidden sm:inline-flex">
          {focused ? "Arrow Keys Active" : "Drag or Focus + Arrows"}
        </span>
      </div>
    </div>
  );
}
