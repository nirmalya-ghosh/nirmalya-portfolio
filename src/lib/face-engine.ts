// Pre-warmed Neural + IR / Low-Light Face Biometric Engine (@vladmandic/face-api)

export type FaceApiModule = typeof import("@vladmandic/face-api");

export interface CameraSensorInfo {
  deviceId: string;
  label: string;
  isIR: boolean;
}

let enginePromise: Promise<{ faceapi: FaceApiModule; backend: string }> | null = null;
const IR_LABEL_REGEX = /\b(ir|infrared|depth|truedepth|hello|nir)\b/i;

/**
 * Loads `@vladmandic/face-api`, configures the fastest available TFJS backend
 * (WebGL with CPU fallback), loads the 3 neural networks from `/models`, and
 * warms up WebGL shaders on a tiny canvas so the very first camera frame runs fast.
 */
export function getFaceEngine(): Promise<{ faceapi: FaceApiModule; backend: string }> {
  if (enginePromise) return enginePromise;

  enginePromise = (async () => {
    const faceapi = await import("@vladmandic/face-api");

    // Prefer GPU WebGL backend for 5-10x faster inference; gracefully fall back to CPU
    let backend = "cpu";
    try {
      const tf = (faceapi as unknown as {
        tf?: {
          setBackend: (name: string) => Promise<boolean>;
          ready: () => Promise<void>;
          getBackend: () => string;
        };
      }).tf;
      if (tf) {
        await tf.setBackend("webgl").catch(() => tf.setBackend("cpu"));
        await tf.ready();
        backend = tf.getBackend?.() || "webgl";
      }
    } catch {
      backend = "cpu";
    }

    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri("/models"),
      faceapi.nets.faceRecognitionNet.loadFromUri("/models"),
    ]);

    // Warm up TFJS shader pipeline on an offscreen 96x96 canvas to avoid first-frame stall
    if (typeof document !== "undefined") {
      try {
        const warmCanvas = document.createElement("canvas");
        warmCanvas.width = 96;
        warmCanvas.height = 96;
        const wCtx = warmCanvas.getContext("2d");
        if (wCtx) {
          wCtx.fillStyle = "#111";
          wCtx.fillRect(0, 0, 96, 96);
          await faceapi
            .detectSingleFace(
              warmCanvas,
              new faceapi.TinyFaceDetectorOptions({ inputSize: 128, scoreThreshold: 0.9 })
            )
            .withFaceLandmarks(true)
            .withFaceDescriptor();
        }
      } catch {
        // non-fatal
      }
    }

    return { faceapi, backend };
  })().catch((err) => {
    enginePromise = null;
    throw err;
  });

  return enginePromise;
}

/** Fire-and-forget preloader triggered before the camera opens. */
export function preloadFaceEngine(): void {
  if (typeof window === "undefined") return;
  getFaceEngine().catch(() => {
    // Will surface cleanly if user starts Face ID scan
  });
}

/** Discovers available front/IR/depth camera sensors exposed by the OS/browser. */
export async function detectCameraSensors(): Promise<CameraSensorInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === "videoinput")
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Camera ${idx + 1}`,
        isIR: IR_LABEL_REGEX.test(d.label || ""),
      }));
  } catch {
    return [];
  }
}

// Precomputed gamma=0.42 lookup table for sub-millisecond dark/IR contrast restoration
const GAMMA_LUT = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  GAMMA_LUT[i] = Math.min(255, Math.round(Math.pow(i / 255, 0.42) * 255));
}

export interface FrameEnhancementResult {
  avgLuma: number;
  isDark: boolean;
  enhancedApplied: boolean;
}

/**
 * Draws the current video frame into a compact processing canvas, measures ambient
 * scene luminance in <0.3ms, and in low-light or Night/IR mode applies min-max
 * histogram stretching + gamma LUT + IR monochrome luma normalization so neural
 * landmark & descriptor extraction remains accurate in dark rooms.
 */
export function prepareNeuralFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  forceNightBoost: boolean
): FrameEnhancementResult {
  const vw = video.videoWidth || 320;
  const vh = video.videoHeight || 240;
  const targetW = 320;
  const targetH = Math.max(180, Math.round((vh / Math.max(1, vw)) * targetW));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { avgLuma: 128, isDark: false, enhancedApplied: false };

  ctx.drawImage(video, 0, 0, targetW, targetH);
  const img = ctx.getImageData(0, 0, targetW, targetH);
  const data = img.data;

  // Sub-sampled fast luminance histogram (~1/8 pixels)
  let sumLuma = 0;
  let sampleCount = 0;
  let minLuma = 255;
  let maxLuma = 0;

  for (let i = 0; i < data.length; i += 32) {
    const luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sumLuma += luma;
    if (luma < minLuma) minLuma = luma;
    if (luma > maxLuma) maxLuma = luma;
    sampleCount++;
  }

  const avgLuma = sampleCount > 0 ? sumLuma / sampleCount : 128;
  const isDark = avgLuma < 72;

  if (!isDark && !forceNightBoost) {
    return { avgLuma: Math.round(avgLuma), isDark: false, enhancedApplied: false };
  }

  // Adaptive histogram stretch + gamma correction (works cleanly for dark RGB & monochrome IR)
  const low = Math.max(0, minLuma * 0.85);
  const span = Math.max(28, maxLuma - low);
  const scale = 255 / span;

  for (let i = 0; i < data.length; i += 4) {
    const r = GAMMA_LUT[Math.min(255, Math.max(0, ((data[i] - low) * scale) | 0))];
    const g = GAMMA_LUT[Math.min(255, Math.max(0, ((data[i + 1] - low) * scale) | 0))];
    const b = GAMMA_LUT[Math.min(255, Math.max(0, ((data[i + 2] - low) * scale) | 0))];
    // Preserve clean luminance-weighted channels for ResNet-34 stability
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }

  ctx.putImageData(img, 0, 0);
  return { avgLuma: Math.round(avgLuma), isDark, enhancedApplied: true };
}
