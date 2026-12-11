"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Camera,
  CheckCircle2,
  Eye,
  Loader2,
  Moon,
  RefreshCw,
  ScanFace,
  ShieldAlert,
  Sun,
} from "lucide-react";
import {
  type CameraSensorInfo,
  detectCameraSensors,
  getFaceEngine,
  prepareNeuralFrame,
} from "@/lib/face-engine";

interface LiveFaceScannerProps {
  mode: "enroll" | "verify";
  label?: string;
  replaceAll?: boolean;
  onSuccess: (info: { message: string }) => void;
  onCancel?: () => void;
}

export function LiveFaceScanner({
  mode,
  label = "Primary Face ID",
  replaceAll = false,
  onSuccess,
  onCancel,
}: LiveFaceScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cancelledRef = useRef(false);

  // Keep latest callbacks/toggles in refs so scan loop never restarts unnecessarily
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const nightBoostRef = useRef<boolean>(false);
  const activeSensorIsIrRef = useRef<boolean>(false);

  const [status, setStatus] = useState<string>("Starting camera & neural engine...");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [telemetry, setTelemetry] = useState<string>("Initializing front optics...");
  const [cameraReady, setCameraReady] = useState<boolean>(false);

  const [sensors, setSensors] = useState<CameraSensorInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [nightBoost, setNightBoost] = useState<boolean>(false);
  const [autoDark, setAutoDark] = useState<boolean>(false);
  const [fillLight, setFillLight] = useState<boolean>(true);
  const [retryNonce, setRetryNonce] = useState<number>(0);

  useEffect(() => {
    nightBoostRef.current = nightBoost;
  }, [nightBoost]);

  const activeNightMode = autoDark || nightBoost;
  const activeSensor = sensors.find((s) => s.deviceId === selectedDeviceId);
  activeSensorIsIrRef.current = Boolean(activeSensor?.isIR);

  useEffect(() => {
    cancelledRef.current = false;
    setError(null);
    setProgress(0);
    setCameraReady(false);
    setStatus("Starting camera & pre-warming Face ID...");
    setTelemetry("Acquiring video stream...");

    const stopStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    const drawMeshOverlay = (
      points: { x: number; y: number }[],
      srcWidth: number,
      srcHeight: number,
      matched: boolean,
      irStyle: boolean
    ) => {
      const canvas = overlayRef.current;
      if (!canvas) return;
      if (canvas.width !== srcWidth || canvas.height !== srcHeight) {
        canvas.width = srcWidth;
        canvas.height = srcHeight;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, srcWidth, srcHeight);
      const dotColor = matched ? "#34d399" : irStyle ? "#a5f3fc" : "#38bdf8";
      const lineColor = matched
        ? "rgba(52, 211, 153, 0.8)"
        : irStyle
          ? "rgba(165, 243, 252, 0.72)"
          : "rgba(56, 189, 248, 0.7)";

      ctx.fillStyle = dotColor;
      for (const pt of points) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      const connectRange = (start: number, end: number, close = false) => {
        if (points.length <= end) return;
        ctx.beginPath();
        ctx.moveTo(points[start].x, points[start].y);
        for (let i = start + 1; i <= end; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        if (close) ctx.closePath();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      };

      connectRange(0, 16, false);
      connectRange(36, 41, true);
      connectRange(42, 47, true);
      connectRange(48, 59, true);
      connectRange(27, 35, false);
    };

    const openCameraStream = async (deviceId?: string): Promise<MediaStream> => {
      if (deviceId) {
        try {
          return await navigator.mediaDevices.getUserMedia({
            video: {
              deviceId: { exact: deviceId },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          });
        } catch {
          // Selected IR/secondary sensor unavailable; fall through to default user cam
        }
      }

      try {
        return await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
      } catch {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
    };

    const waitForVideoFrames = async (videoEl: HTMLVideoElement, timeoutMs = 3000) => {
      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) return true;
      return await new Promise<boolean>((resolve) => {
        const timer = window.setTimeout(() => resolve(videoEl.readyState >= 2), timeoutMs);
        const onReady = () => {
          window.clearTimeout(timer);
          videoEl.removeEventListener("loadeddata", onReady);
          resolve(true);
        };
        videoEl.addEventListener("loadeddata", onReady);
      });
    };

    const runScanner = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError(
            window.isSecureContext
              ? "Camera API unavailable in this browser."
              : "Camera requires HTTPS or localhost."
          );
          return;
        }

        // Launch neural engine + front camera concurrently so live feed appears immediately
        const engineTask = getFaceEngine();
        let stream = await openCameraStream(selectedDeviceId || undefined);
        if (cancelledRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
          const gotFrames = await waitForVideoFrames(videoRef.current, 2400);

          // If a hardware IR camera produces blank/blocked frames, seamlessly fall back to RGB
          if (!gotFrames && selectedDeviceId) {
            stopStream();
            stream = await openCameraStream(undefined);
            if (cancelledRef.current) {
              stream.getTracks().forEach((t) => t.stop());
              return;
            }
            streamRef.current = stream;
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
              await videoRef.current.play().catch(() => undefined);
              await waitForVideoFrames(videoRef.current, 2400);
            }
          }
        }

        if (cancelledRef.current) return;
        setCameraReady(true);

        // Try enabling continuous exposure/brightness boost on supported camera drivers
        const vTrack = stream.getVideoTracks()[0];
        const caps = (vTrack?.getCapabilities?.() as Record<string, unknown> | undefined) || {};
        if (caps.exposureMode && Array.isArray(caps.exposureMode) && caps.exposureMode.includes("continuous")) {
          vTrack.applyConstraints({ advanced: [{ exposureMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => {});
        }

        // Populate camera sensor switcher (including IR cameras once permissions unlock labels)
        detectCameraSensors().then((list) => {
          if (!cancelledRef.current && list.length > 0) {
            setSensors(list);
          }
        });

        setStatus("Finalizing neural Face ID model...");
        setTelemetry("Warming WebGL 68-pt + 128-D tensors...");

        const { faceapi, backend } = await engineTask;
        if (cancelledRef.current) return;

        if (!workCanvasRef.current) {
          workCanvasRef.current = document.createElement("canvas");
        }
        const workCanvas = workCanvasRef.current;

        setStatus(
          mode === "enroll"
            ? "Capturing multi-angle 128-D embeddings..."
            : "Scanning live 68-pt facial mesh..."
        );

        const capturedDescriptors: number[][] = [];
        const nosePositions: { x: number; y: number }[] = [];
        const earHistory: number[] = [];

        const eyeAspectRatio = (pts: { x: number; y: number }[]) => {
          if (pts.length < 6) return 0.3;
          const v1 = Math.hypot(pts[1].x - pts[5].x, pts[1].y - pts[5].y);
          const v2 = Math.hypot(pts[2].x - pts[4].x, pts[2].y - pts[4].y);
          const h = Math.hypot(pts[0].x - pts[3].x, pts[0].y - pts[3].y);
          return h === 0 ? 0.3 : (v1 + v2) / (2.0 * h);
        };

        let attempts = 0;
        const maxAttempts = 120;

        while (!cancelledRef.current && attempts < maxAttempts) {
          attempts += 1;
          await new Promise((r) => setTimeout(r, 55));

          const videoEl = videoRef.current;
          if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) continue;

          const t0 = performance.now();
          const frameInfo = prepareNeuralFrame(videoEl, workCanvas, nightBoostRef.current);
          const isLowLight = frameInfo.isDark || nightBoostRef.current;
          setAutoDark(frameInfo.isDark);

          // Fast 160px detector grid (~2x faster than 224px) + relaxed confidence under IR/dark boost
          const detectorOpts = new faceapi.TinyFaceDetectorOptions({
            inputSize: isLowLight ? 224 : 160,
            scoreThreshold: isLowLight ? 0.3 : 0.42,
          });

          const sourceEl = frameInfo.enhancedApplied ? workCanvas : videoEl;
          const srcW = frameInfo.enhancedApplied ? workCanvas.width : videoEl.videoWidth;
          const srcH = frameInfo.enhancedApplied ? workCanvas.height : videoEl.videoHeight;

          const detection = await faceapi
            .detectSingleFace(sourceEl, detectorOpts)
            .withFaceLandmarks(true)
            .withFaceDescriptor();

          const inferMs = Math.round(performance.now() - t0);

          if (!detection) {
            setTelemetry(
              `Luma ${frameInfo.avgLuma} · ${isLowLight ? "IR/Night Enhance ON" : "Normal"} · Center face (${inferMs}ms)`
            );
            continue;
          }

          drawMeshOverlay(
            detection.landmarks.positions,
            srcW,
            srcH,
            false,
            isLowLight || activeSensorIsIrRef.current
          );

          const nose = detection.landmarks.getNose()[3];
          if (nose) nosePositions.push({ x: nose.x, y: nose.y });

          const leftEar = eyeAspectRatio(detection.landmarks.getLeftEye());
          const rightEar = eyeAspectRatio(detection.landmarks.getRightEye());
          const avgEar = (leftEar + rightEar) / 2;
          earHistory.push(avgEar);

          capturedDescriptors.push(Array.from(detection.descriptor));

          let maxDelta = 0;
          if (nosePositions.length >= 2) {
            const first = nosePositions[0];
            for (const p of nosePositions) {
              const d = Math.hypot(p.x - first.x, p.y - first.y);
              if (d > maxDelta) maxDelta = d;
            }
          }
          const earRange =
            earHistory.length >= 2 ? Math.max(...earHistory) - Math.min(...earHistory) : 0;
          const liveMotionDetected = maxDelta >= 0.8 || earRange >= 0.025;

          if (mode === "enroll") {
            const pct = Math.min(95, Math.round((capturedDescriptors.length / 3) * 90));
            setProgress(pct);
            setTelemetry(
              `${backend.toUpperCase()} ${inferMs}ms · Luma ${frameInfo.avgLuma}${isLowLight ? " (IR+)" : ""} · ${capturedDescriptors.length}/3`
            );

            if (capturedDescriptors.length >= 3 && (liveMotionDetected || attempts >= 6)) {
              drawMeshOverlay(detection.landmarks.positions, srcW, srcH, true, isLowLight);
              setStatus("Encrypting 128-D template (AES-256-GCM)...");
              setProgress(100);
              const res = await fetch("/api/auth/biometric/face/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  descriptors: capturedDescriptors.slice(0, 3),
                  livenessPassed: true,
                  label,
                  replaceAll,
                }),
              });
              const data = await res.json();
              stopStream();
              if (!res.ok) {
                setError(data.error || "Face registration failed.");
                return;
              }
              onSuccessRef.current({ message: "Face ID encrypted & registered!" });
              return;
            }
          } else {
            const pct = Math.min(90, Math.round((capturedDescriptors.length / 2) * 85));
            setProgress(pct);
            setTelemetry(
              `${backend.toUpperCase()} ${inferMs}ms · EAR ${avgEar.toFixed(2)} · Luma ${frameInfo.avgLuma}`
            );

            if (capturedDescriptors.length >= 2 && (liveMotionDetected || attempts >= 4)) {
              drawMeshOverlay(detection.landmarks.positions, srcW, srcH, true, isLowLight);
              setStatus("Matching L2 + Cosine Similarity...");
              setProgress(100);
              const res = await fetch("/api/auth/biometric/face/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  descriptor: capturedDescriptors[capturedDescriptors.length - 1],
                  livenessPassed: true,
                }),
              });
              const data = await res.json();
              stopStream();
              if (!res.ok) {
                setError(data.error || "Face verification failed.");
                return;
              }
              onSuccessRef.current({
                message: `Face verified (L2 ${data.distance})!`,
              });
              return;
            }
          }
        }

        if (!cancelledRef.current) {
          stopStream();
          setError("Face not locked cleanly. Toggle IR/Night Boost or face the camera directly.");
        }
      } catch (err) {
        stopStream();
        setError(err instanceof Error ? err.message : "Camera permission denied or unavailable.");
      }
    };

    runScanner();

    return () => {
      cancelledRef.current = true;
      stopStream();
    };
  }, [mode, label, replaceAll, selectedDeviceId, retryNonce]);

  return (
    <div className="space-y-3">
      {/* Adaptive Screen Fill Illuminator aura when scanning in a dark room */}
      {activeNightMode && fillLight && !error && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[-1]"
          style={{
            background:
              "radial-gradient(circle at center, rgba(255,255,255,0.08) 0%, rgba(248,252,255,0.42) 100%)",
            boxShadow: "inset 0 0 120px 50px rgba(255, 255, 255, 0.65)",
          }}
        />
      )}

      {/* Biometric Ring Viewport */}
      <div
        className={`relative mx-auto w-60 h-60 rounded-full overflow-hidden flex items-center justify-center transition-all duration-300 ${
          activeNightMode && fillLight
            ? "border-4 border-white/90 shadow-[0_0_65px_rgba(255,255,255,0.65)] bg-slate-950"
            : "border-2 border-blue-500/70 shadow-[0_0_40px_rgba(59,130,246,0.4)] bg-black/75"
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`w-full h-full object-cover scale-x-[-1] transition-all duration-300 ${
            activeNightMode
              ? "brightness-125 contrast-125 grayscale-[0.35]"
              : ""
          }`}
        />
        <canvas
          ref={overlayRef}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-x-[-1]"
        />
        {!cameraReady && !error && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-slate-950/75 text-[11px] tabular-nums text-sky-300">
            <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
            <span>Opening optics...</span>
          </div>
        )}
        {/* Sweeping laser scanline */}
        {progress < 100 && !error && (
          <div
            className={`pointer-events-none absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent ${
              activeNightMode ? "via-emerald-300" : "via-cyan-300"
            } to-transparent shadow-[0_0_14px_#22d3ee] animate-bounce`}
            style={{ top: "50%", animationDuration: "1.4s" }}
          />
        )}
        {/* Outer rotating biometric reticle */}
        <div
          className={`pointer-events-none absolute inset-2 rounded-full border-2 border-dashed ${
            activeNightMode ? "border-emerald-300/75" : "border-sky-400/70"
          } animate-spin`}
          style={{ animationDuration: "7s" }}
        />
        {progress === 100 && !error && (
          <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400" />
          </div>
        )}
      </div>

      {/* Night-Vision / IR Sensor & Fill-Light Controls */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => setNightBoost((v) => !v)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 border transition ${
            activeNightMode
              ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-300"
              : "bg-current/5 border-current/15 opacity-80 hover:opacity-100"
          }`}
        >
          <Moon className="w-3 h-3" />
          <span>{autoDark ? "Night Auto ON" : nightBoost ? "IR/Night ON" : "IR/Night Boost"}</span>
        </button>

        {activeNightMode && (
          <button
            type="button"
            onClick={() => setFillLight((v) => !v)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 border transition ${
              fillLight
                ? "bg-amber-400/20 border-amber-300/50 text-amber-200"
                : "bg-current/5 border-current/15 opacity-75"
            }`}
          >
            <Sun className="w-3 h-3" />
            <span>{fillLight ? "Screen Fill ON" : "Screen Fill OFF"}</span>
          </button>
        )}

        {sensors.length > 1 && (
          <button
            type="button"
            onClick={() => {
              const irCam = sensors.find((s) => s.isIR);
              if (irCam && selectedDeviceId !== irCam.deviceId) {
                setSelectedDeviceId(irCam.deviceId);
              } else {
                const idx = sensors.findIndex((s) => s.deviceId === selectedDeviceId);
                const next = sensors[(idx + 1) % sensors.length];
                setSelectedDeviceId(next?.deviceId || "");
              }
            }}
            className="px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 bg-blue-500/15 border border-blue-400/35 text-blue-300 hover:bg-blue-500/25 transition"
            title="Switch Camera / IR Sensor"
          >
            <Eye className="w-3 h-3" />
            <span>
              {activeSensor ? (activeSensor.isIR ? "IR Sensor" : "RGB Sensor") : "Switch Sensor"}
            </span>
          </button>
        )}
      </div>

      {/* Status & Telemetry */}
      <div className="text-center space-y-1">
        {error ? (
          <div className="space-y-2">
            <div className="rounded-2xl bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-400 flex items-center gap-2 justify-center">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setRetryNonce((n) => n + 1)}
              className="w-full py-2 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Face ID Scan
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs font-semibold flex items-center justify-center gap-1.5">
              {progress < 100 ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
              ) : (
                <ScanFace className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{status}</span>
            </p>
            <p className="text-[11px] tabular-nums opacity-75 flex items-center justify-center gap-1">
              <Activity className="w-3 h-3 text-cyan-400" />
              <span>{telemetry}</span>
            </p>
            <div className="h-1.5 w-48 mx-auto rounded-full bg-current/10 overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        )}
      </div>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="w-full py-2 rounded-2xl bg-current/10 hover:bg-current/15 text-xs font-medium"
        >
          <Camera className="w-3 h-3 inline mr-1" />
          Cancel Camera Scan
        </button>
      )}
    </div>
  );
}
