import crypto from "crypto";

function getVaultKey(): Buffer {
  const secret =
    process.env.BIOMETRIC_ENCRYPTION_KEY ||
    process.env.AUTH_SECRET ||
    "nirmalya-liquid-glass-dev-secret-change-in-prod";
  return crypto.scryptSync(secret, "ng-biometric-vault-aes256gcm-v1", 32);
}

export function validateDescriptor(arr: unknown): arr is number[] {
  return (
    Array.isArray(arr) &&
    arr.length === 128 &&
    arr.every((v) => typeof v === "number" && Number.isFinite(v))
  );
}

export function encryptFaceDescriptors(descriptors: number[][]) {
  if (!Array.isArray(descriptors) || descriptors.length === 0) {
    throw new Error("At least one valid 128-D face descriptor is required.");
  }
  for (const d of descriptors) {
    if (!validateDescriptor(d)) {
      throw new Error("Invalid 128-D facial embedding format.");
    }
  }

  const key = getVaultKey();
  const iv = crypto.randomBytes(12);
  const plaintext = JSON.stringify(descriptors);
  const sha256 = crypto.createHash("sha256").update(plaintext).digest("hex");

  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString("base64url"),
    authTag: authTag.toString("base64url"),
    ciphertext: encrypted.toString("base64url"),
    sha256,
    sampleCount: descriptors.length,
  };
}

export function decryptFaceDescriptors(record: {
  iv: string;
  authTag: string;
  ciphertext: string;
  sha256: string;
}): number[][] {
  const key = getVaultKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(record.iv, "base64url")
  );
  decipher.setAuthTag(Buffer.from(record.authTag, "base64url"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(record.ciphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");

  const checkHash = crypto.createHash("sha256").update(decrypted).digest("hex");
  if (checkHash !== record.sha256) {
    throw new Error("Biometric template integrity check failed.");
  }

  const parsed = JSON.parse(decrypted) as unknown;
  if (!Array.isArray(parsed) || !parsed.every(validateDescriptor)) {
    throw new Error("Corrupted biometric template.");
  }
  return parsed;
}

export function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < 128; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < 128; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// High-security dual-metric thresholds supporting both daylight & IR/dark enhancement
// (Euclidean <= 0.50 AND Cosine Similarity >= 0.88)
export const STRICT_FACE_THRESHOLD = 0.50;
export const STRICT_COSINE_THRESHOLD = 0.88;

export function matchLiveFace(
  liveDescriptor: number[],
  storedTemplates: {
    id: string;
    label: string;
    iv: string;
    authTag: string;
    ciphertext: string;
    sha256: string;
  }[]
): {
  matched: boolean;
  bestDistance: number;
  bestCosine: number;
  matchedLabel?: string;
} {
  if (!validateDescriptor(liveDescriptor)) {
    throw new Error("Invalid live facial descriptor.");
  }

  let bestDistance = Number.POSITIVE_INFINITY;
  let bestCosine = -1;
  let matchedLabel: string | undefined;

  for (const tpl of storedTemplates) {
    const samples = decryptFaceDescriptors(tpl);
    for (const sample of samples) {
      const dist = euclideanDistance(liveDescriptor, sample);
      const cos = cosineSimilarity(liveDescriptor, sample);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestCosine = cos;
        matchedLabel = tpl.label;
      }
    }
  }

  return {
    matched: bestDistance <= STRICT_FACE_THRESHOLD && bestCosine >= STRICT_COSINE_THRESHOLD,
    bestDistance: Number(bestDistance.toFixed(4)),
    bestCosine: Number(bestCosine.toFixed(4)),
    matchedLabel,
  };
}
