import fs from "fs/promises";
import path from "path";
import { PortfolioStore } from "@/types/portfolio";
import { structureProject } from "./showcase";
import { DEFAULT_PORTFOLIO_STORE } from "./default-data";
import { supabasePortfolioTable } from "./security-store";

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
  const defaults = DEFAULT_PORTFOLIO_STORE.content;
  const previous = parsed.content;
  const hasLegacyAbout =
    previous?.aboutParagraphs?.[0]?.startsWith("I'm Nirmalya Ghosh, a second-year Computer Science undergraduate") ||
    !Array.isArray(parsed.content?.aboutParagraphs) ||
    parsed.content.aboutParagraphs.length === 0 ||
    parsed.content.aboutParagraphs[0]?.startsWith("I am a passionate B.Tech CSE student at KIIT");
  const mergedSectionCopy = {
    ...DEFAULT_PORTFOLIO_STORE.content.sectionCopy!,
    ...(parsed.content?.sectionCopy || {}),
  };
  if (mergedSectionCopy.contactDescription?.startsWith("Ready for internships and collaborations in AI/ML")) {
    mergedSectionCopy.contactDescription = defaults.sectionCopy!.contactDescription;
  }
  if (mergedSectionCopy.certificationsEyebrow === "VERIFIED CREDENTIALS") {
    mergedSectionCopy.certificationsEyebrow = defaults.sectionCopy!.certificationsEyebrow;
  }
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
      headline: previous?.headline && previous.headline !== "Software Builder & AI/ML Engineer" ? previous.headline : defaults.headline,
      availabilityText: previous?.availabilityText && !previous.availabilityText.startsWith("Open for Internships") ? previous.availabilityText : defaults.availabilityText,
      subheadline: previous?.subheadline && !previous.subheadline.startsWith("I turn algorithms, data") && previous.subheadline!=="I’m a second-year Computer Science student in my fourth semester at KIIT University. I’m open to internships, research and engineering roles across disciplines." ? previous.subheadline : defaults.subheadline,
      eyebrow:
        parsed.content?.eyebrow?.startsWith("2nd-Year") ||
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
          ? parsed.content.quickFacts.map(fact => {
              const updated = defaults.quickFacts?.find(item => item.id === fact.id);
              return updated && (fact.detail?.includes("2nd Year CSE") || fact.value === "Open for Internships" || fact.detail === "First-principles systems & algorithms") ? updated : fact;
            })
          : DEFAULT_PORTFOLIO_STORE.content.quickFacts,
      buildProcess:
        Array.isArray(parsed.content?.buildProcess) && parsed.content.buildProcess.length > 0
          ? parsed.content.buildProcess
          : DEFAULT_PORTFOLIO_STORE.content.buildProcess,
      contact: {
        ...DEFAULT_PORTFOLIO_STORE.content.contact,
        ...(parsed.content?.contact || {}),
        resumeUrl: previous?.contact?.resumeUrl && previous.contact.resumeUrl !== "https://nirmalya-ghosh.vercel.app/resume.pdf"
          ? previous.contact.resumeUrl : defaults.contact.resumeUrl,
        openTo: previous?.contact?.openTo?.includes("AI/ML Builds") ? defaults.contact.openTo : previous?.contact?.openTo ?? defaults.contact.openTo,
      },
      sectionCopy: mergedSectionCopy,
    },
    customProjects: Array.isArray(parsed.customProjects)
      ? parsed.customProjects.map((project) =>
          project.id === structureProject.id &&
          (project.liveUrl === "/projects?highlight=structure-x" ||
            project.githubUrl === "https://github.com/nirmalya-ghosh")
            ? { ...project, ...structureProject, metrics: undefined }
            : project
        )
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
    webauthnCredentials: Array.isArray(parsed.webauthnCredentials)
      ? parsed.webauthnCredentials
      : [],
  };
}

async function readSupabaseSnapshot(table: NonNullable<ReturnType<typeof supabasePortfolioTable>>) {
  const res = await fetch(`${table.url}?id=eq.${SUPABASE_ROW_ID}&select=data,updated_at`, {
    headers: table.headers,
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error("Portfolio storage unavailable");
  const rows = (await res.json()) as { data: Partial<PortfolioStore>; updated_at: string }[];
  if (!rows[0]) throw new Error("Portfolio storage is uninitialized");
  return { store: mergeWithDefaults(rows[0].data), version: rows[0].updated_at };
}

export async function readAuthenticationStore() {
  const table = supabasePortfolioTable();
  if (table) return (await readSupabaseSnapshot(table)).store;
  if (process.env.VERCEL) throw new Error("Owner authentication storage unavailable");
  return readStore();
}

/** Retry if another request updated the shared portfolio row. */
export async function updatePortfolioStore<T>(update: (store: PortfolioStore) => T): Promise<T> {
  const table = supabasePortfolioTable();
  if (!table) {
    if (process.env.VERCEL) throw new Error("Portfolio storage unavailable");
    const store = structuredClone(await readStore());
    const result = update(store);
    await writeStore(store);
    return result;
  }

  for (let attempt = 0; attempt < 4; attempt++) {
    const { store, version } = await readSupabaseSnapshot(table);
    const result = update(store);
    const updatedAt = new Date(Math.max(Date.now(), Date.parse(version) + 1)).toISOString();
    const query = new URLSearchParams({
      id: `eq.${SUPABASE_ROW_ID}`, updated_at: `eq.${version}`, select: "id",
    });
    const response = await fetch(`${table.url}?${query}`, {
      method: "PATCH",
      headers: { ...table.headers, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ data: store, updated_at: updatedAt }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Portfolio storage unavailable");
    if ((await response.json()).length === 1) return result;
  }
  throw new Error("Portfolio storage is busy");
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
  if (hasSupabase()) {
    // Content editors must not overwrite concurrent changes to passkeys or the contact inbox.
    return updatePortfolioStore((store) => {
      store.content = merged.content;
      store.customProjects = merged.customProjects;
      store.githubOverrides = merged.githubOverrides;
      store.certifications = merged.certifications;
      return store;
    });
  }

  memoryStore = merged;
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
