import fs from "fs/promises";
import path from "path";
import { PortfolioStore } from "@/types/portfolio";
import { DEFAULT_PORTFOLIO_STORE } from "./default-data";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "portfolio-store.json");
const REDIS_KEY = "nirmalya:portfolio:store:v1";
const SUPABASE_ROW_ID = "primary";

let memoryStore: PortfolioStore | null = null;

function hasSupabase(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function hasUpstash(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

function mergeWithDefaults(parsed: Partial<PortfolioStore> | null | undefined): PortfolioStore {
  if (!parsed) return structuredClone(DEFAULT_PORTFOLIO_STORE);
  const hasLegacyAbout =
    !Array.isArray(parsed.content?.aboutParagraphs) ||
    parsed.content.aboutParagraphs.length === 0 ||
    parsed.content.aboutParagraphs[0]?.startsWith("I am a passionate B.Tech CSE student at KIIT");
  const mergedSectionCopy = {
    ...DEFAULT_PORTFOLIO_STORE.content.sectionCopy!,
    ...(parsed.content?.sectionCopy || {}),
  };
  if (mergedSectionCopy.aboutEyebrow === "Profile") {
    mergedSectionCopy.aboutEyebrow = DEFAULT_PORTFOLIO_STORE.content.sectionCopy!.aboutEyebrow;
  }
  if (mergedSectionCopy.aboutHeading === "About Me") {
    mergedSectionCopy.aboutHeading = DEFAULT_PORTFOLIO_STORE.content.sectionCopy!.aboutHeading;
  }
  if (
    mergedSectionCopy.proofEyebrow === "Verified Engineering Proof" ||
    mergedSectionCopy.proofEyebrow === "CODING METRICS"
  ) {
    mergedSectionCopy.proofEyebrow = DEFAULT_PORTFOLIO_STORE.content.sectionCopy!.proofEyebrow;
  }
  if (mergedSectionCopy.proofHeading === "Algorithmic Rigor & Live Activity") {
    mergedSectionCopy.proofHeading = DEFAULT_PORTFOLIO_STORE.content.sectionCopy!.proofHeading;
  }
  if (mergedSectionCopy.skillsEyebrow === "Capability Stack") {
    mergedSectionCopy.skillsEyebrow = DEFAULT_PORTFOLIO_STORE.content.sectionCopy!.skillsEyebrow;
  }
  if (mergedSectionCopy.skillsHeading === "Categorized Skills") {
    mergedSectionCopy.skillsHeading = DEFAULT_PORTFOLIO_STORE.content.sectionCopy!.skillsHeading;
  }

  return {
    content: {
      ...DEFAULT_PORTFOLIO_STORE.content,
      ...(parsed.content || {}),
      eyebrow:
        !parsed.content?.eyebrow ||
        parsed.content.eyebrow === "19-year-old B.Tech CSE student at KIIT ('29)"
          ? DEFAULT_PORTFOLIO_STORE.content.eyebrow
          : parsed.content.eyebrow,
      aboutLead:
        parsed.content?.aboutLead || DEFAULT_PORTFOLIO_STORE.content.aboutLead,
      aboutParagraphs: hasLegacyAbout
        ? DEFAULT_PORTFOLIO_STORE.content.aboutParagraphs
        : parsed.content!.aboutParagraphs!,
      aboutHighlights:
        Array.isArray(parsed.content?.aboutHighlights) && parsed.content.aboutHighlights.length > 0
          ? parsed.content.aboutHighlights
          : DEFAULT_PORTFOLIO_STORE.content.aboutHighlights,
      quickFacts:
        Array.isArray(parsed.content?.quickFacts) && parsed.content.quickFacts.length > 0
          ? parsed.content.quickFacts
          : DEFAULT_PORTFOLIO_STORE.content.quickFacts,
      buildProcess:
        Array.isArray(parsed.content?.buildProcess) && parsed.content.buildProcess.length > 0
          ? parsed.content.buildProcess
          : DEFAULT_PORTFOLIO_STORE.content.buildProcess,
      contact: {
        ...DEFAULT_PORTFOLIO_STORE.content.contact,
        ...(parsed.content?.contact || {}),
      },
      sectionCopy: mergedSectionCopy,
    },
    customProjects: Array.isArray(parsed.customProjects)
      ? parsed.customProjects
      : DEFAULT_PORTFOLIO_STORE.customProjects,
    githubOverrides: parsed.githubOverrides || {},
    certifications:
      Array.isArray(parsed.certifications) &&
      parsed.certifications.length > 2 &&
      !parsed.certifications.some((c) => c.title?.startsWith("Verified Certificate "))
        ? parsed.certifications
        : DEFAULT_PORTFOLIO_STORE.certifications,
    contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
    encryptedFaceTemplates: Array.isArray(parsed.encryptedFaceTemplates)
      ? parsed.encryptedFaceTemplates
      : [],
    biometricLockout: parsed.biometricLockout,
    webauthnCredentials: Array.isArray(parsed.webauthnCredentials)
      ? parsed.webauthnCredentials.filter(
          (c) =>
            c.deviceLabel !== "Win32" &&
            c.deviceLabel !== "Primary Device" &&
            c.deviceLabel !== "Face / Biometric Passkey"
        )
      : [],
    currentChallenge: parsed.currentChallenge,
  };
}

export async function readStore(): Promise<PortfolioStore> {
  if (hasSupabase()) {
    try {
      const res = await fetch(
        `${process.env.SUPABASE_URL}/rest/v1/nirmalya_portfolio_store?id=eq.${SUPABASE_ROW_ID}&select=data`,
        {
          headers: {
            apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
            Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY!}`,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as { data?: Partial<PortfolioStore> }[];
        if (Array.isArray(rows) && rows[0]?.data) {
          memoryStore = mergeWithDefaults(rows[0].data);
          return memoryStore;
        }
      }
    } catch {
      // Fall through to Upstash/file/memory store
    }
  }

  if (hasUpstash()) {
    try {
      const res = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/get/${REDIS_KEY}`, {
        headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (json.result) {
          return mergeWithDefaults(JSON.parse(json.result));
        }
      }
    } catch {
      // Fall through to file/memory store
    }
  }

  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<PortfolioStore>;
    memoryStore = mergeWithDefaults(parsed);
    return memoryStore;
  } catch {
    if (!memoryStore) {
      memoryStore = structuredClone(DEFAULT_PORTFOLIO_STORE);
    }
    return memoryStore;
  }
}

export async function writeStore(nextStore: PortfolioStore): Promise<PortfolioStore> {
  const merged = mergeWithDefaults(nextStore);
  memoryStore = merged;

  if (hasSupabase()) {
    try {
      const res = await fetch(
        `${process.env.SUPABASE_URL}/rest/v1/nirmalya_portfolio_store?on_conflict=id`,
        {
          method: "POST",
          headers: {
            apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
            Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY!}`,
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates",
          },
          body: JSON.stringify({
            id: SUPABASE_ROW_ID,
            data: merged,
            updated_at: new Date().toISOString(),
          }),
        }
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("[Supabase writeStore failed]", res.status, errText);
      }
    } catch (err) {
      console.error("[Supabase writeStore exception]", err);
    }
  }

  if (hasUpstash()) {
    try {
      await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/set/${REDIS_KEY}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(JSON.stringify(merged)),
      });
    } catch {
      // Ignore remote error and still try disk
    }
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(merged, null, 2), "utf-8");
  } catch {
    // Read-only serverless filesystem fallback keeps memoryStore updated
  }

  return merged;
}
