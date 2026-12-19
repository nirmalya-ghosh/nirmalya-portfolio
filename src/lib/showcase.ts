import type { ProjectItem } from "@/types/portfolio";

export type EvidenceLink = { label: string; href: string };
type Stage = { title: string; input: string; output: string; path: string };
type CaseStudy = {
  slug: string;
  title: string;
  field: string;
  summary: string;
  problem: string;
  role: string;
  team: string;
  decision: string;
  limitation: string;
  stack: string[];
  repo: string;
  demo?: string;
  evidence: EvidenceLink[];
  stages: Stage[];
};

const github = "https://github.com/nirmalya-ghosh";
const android = "android/PRANSETU/app/src/main/java/com/pransetu/app/core";
export const nasaLetter = "/achievements/nasa-letter-of-recognition.jpg";
export const resumeDownload = "https://nirmalya-ghosh.vercel.app/resume.pdf";

export const caseStudies: CaseStudy[] = [
  {
    slug: "structure-x", title: "Structure-X", field: "Explainable machine learning",
    summary: "Three models turn simulated infrastructure readings into one risk score. Engineers can trace each signal?s contribution.",
    problem: "A dashboard full of sensor readings can show that something changed without telling an operator which signal deserves attention.",
    role: "I helped turn the risk-analysis workflow into a full-stack, interactive demo with a dashboard and an explainability view.",
    team: "Team Decoders · Nirmalya Ghosh, Aarush Sharma and Md Wasiullah · Echelon 2026 winners",
    decision: "Combine complementary model signals in one interpretable score. Keep the contribution of each signal visible alongside the overall category.",
    limitation: "The prototype uses synthetic telemetry. Validation against real infrastructure data and expert review would be necessary before operational use.",
    stack: ["Python", "FastAPI", "PyTorch", "XGBoost", "SHAP", "Plotly"],
    repo: `${github}/StructureX`, demo: "https://structurex.vercel.app/",
    evidence: [
      { label: "Echelon submission repository", href: `${github}/StructureX_echelon_2026_TeamDecoders` },
      { label: "Analysis test script", href: `${github}/StructureX/blob/main/StructureX/scripts/test_analyze.py` },
      { label: "Sample telemetry generator", href: `${github}/StructureX/blob/main/StructureX/scripts/generate_sample_csv.py` },
    ],
    stages: [
      { title: "Validate telemetry", input: "Simulated or uploaded measurements", output: "Validated records ready for feature engineering", path: "StructureX/backend/data/validation.py" },
      { title: "Fuse model outputs", input: "Anomaly, failure, environmental and degradation scores", output: "Weighted score and risk category", path: "StructureX/backend/risk/fusion.py" },
      { title: "Explain model results", input: "Features and model predictions", output: "Feature-level explanations via SHAP", path: "StructureX/backend/explainability/shap_engine.py" },
    ],
  },
  {
    slug: "vitalis", title: "Vitalis", field: "Computer vision & signal quality",
    summary: "Vitalis pairs a camera check-in with a wellness dashboard. Compare six seconds of simulated signal under steady, dim and moving conditions.",
    problem: "Camera-derived wellness signals can be convenient, but motion and poor lighting make estimates harder to interpret.",
    role: "I built the Vitalis prototype and designed a dashboard to present camera-based wellness check-ins.",
    team: "Prototype developed from the Astra-Care concept.",
    decision: "Treat signal quality as part of the interface. When a trace is unreliable, show that uncertainty before displaying an estimate.",
    limitation: "The examples here illustrate signal degradation. They do not measure the live prototype’s accuracy or provide clinical assessment.",
    stack: ["React", "Camera API", "Python", "FastAPI"],
    repo: `${github}/vitalis`, demo: "https://vitalisrppg.vercel.app/",
    evidence: [{ label: "Backend API tests", href: `${github}/vitalis/blob/main/backend/tests/test_vitalis_api.py` }],
    stages: [
      { title: "Camera check-in", input: "Browser camera", output: "The React interface guides a worker through a face scan and generates illustrative readings.", path: "frontend/src/App.js" },
      { title: "Scan history", input: "Python API", output: "The backend stores scan records and retrieves previous results for the dashboard.", path: "backend/server.py" },
      { title: "API checks", input: "Regression tests", output: "Test requests check response fields and endpoint behavior independently of measurement accuracy.", path: "backend/tests/test_vitalis_api.py" },
    ],
  },
  {
    slug: "pransetu", title: "PRANSETU", field: "Offline-first Android systems",
    summary: "PRANSETU saves an SOS on the phone and tracks the same request through retries, server delivery and operator acknowledgment.",
    problem: "During connectivity loss, people need to know if an SOS is saved, received by the server, or acknowledged by a responder.",
    role: "I co-developed PRANSETU and authored the merged pull request that established its architecture, delivery states, and offline SOS design.",
    team: "Team Decoders · Smart India Hackathon 2026 project",
    decision: "Use a stable SOS identifier and explicit delivery states so retries can reference the same record and the app can communicate progress.",
    limitation: "Local storage or a nearby relay does not guarantee receipt. Server delivery needs a reachable gateway. The walkthrough is a simulation of the documented flow.",
    stack: ["Kotlin", "Android", "React", "FastAPI", "Supabase"],
    repo: `${github}/PRANSETU-sih-26`, demo: "https://pransetu-v1.vercel.app/",
    evidence: [
      { label: "Merged architecture PR", href: `${github}/PRANSETU-sih-26/pull/1` },
      { label: "Android CI workflow", href: `${github}/PRANSETU-sih-26/actions/workflows/android-build.yml` },
      { label: "SOS protocol", href: `${github}/PRANSETU-sih-26/blob/main/docs/sos-protocol.md` },
    ],
    stages: [
      { title: "Save locally", input: "A citizen’s SOS request", output: "Persistent local record with a stable ID", path: `${android}/data/repository/RoomSosRepository.kt` },
      { title: "Sync", input: "A queued request and a reachable network path", output: "Retryable delivery of the same SOS record", path: `${android}/network/sync/SosSyncWorker.kt` },
      { title: "Track acknowledgment", input: "Local, server and operator state changes", output: "Delivery status shown to the sender", path: `${android}/sos/DeliveryState.kt` },
    ],
  },
  {
    slug: "aadhaarinsight-pro", title: "AadhaarInsight Pro", field: "Reproducible data science",
    summary: "Team Coding Catalysts analyzed over five million aggregate records across 36 regions. The published forecast achieved an R? of 0.53.",
    problem: "Large enrollment and update datasets make it difficult to compare trends and identify where a forecast needs more scrutiny.",
    role: "I contributed to Team Coding Catalysts’ analytics pipeline and dashboard for the UIDAI Data Hackathon.",
    team: "Team Coding Catalysts · UIDAI Data Hackathon 2026 submission",
    decision: "Separate data cleaning, exploratory analysis, and forecasting into notebooks so readers can follow each transformation.",
    limitation: "The submission reports R² of 0.53. A credible deployment decision needs a dated holdout and a transparent comparison against a simple baseline.",
    stack: ["Python", "Pandas", "scikit-learn", "Jupyter"],
    repo: `${github}/UIDAI_DATA_HACKATHON_2026_NIRMALYAGHOSH`,
    evidence: [
      { label: "Forecasting notebook and evaluation", href: `${github}/UIDAI_DATA_HACKATHON_2026_NIRMALYAGHOSH/blob/main/notebooks/05_forecasting_anomaly.ipynb` },
      { label: "Published enrollment forecast chart", href: `${github}/UIDAI_DATA_HACKATHON_2026_NIRMALYAGHOSH/blob/main/outputs/charts/enrollment_forecast.png` },
    ],
    stages: [
      { title: "Clean", input: "Enrollment and update aggregates", output: "Prepared tables for consistent analysis", path: "notebooks/01_data_cleaning.ipynb" },
      { title: "Explore", input: "Prepared aggregate tables", output: "Distributions and exploratory summaries", path: "notebooks/02_univariate_analysis.ipynb" },
      { title: "Evaluate", input: "Features and evaluation data", output: "Forecasts and model results", path: "notebooks/05_forecasting_anomaly.ipynb" },
    ],
  },
];

const aliases: Record<string, string> = {
  structurex: "structure-x",
  "pransetu-sih-26": "pransetu",
  "uidai_data_hackathon_2026_nirmalyaghosh": "aadhaarinsight-pro",
};
export function getCaseStudy(slug: string) {
  return caseStudies.find((item) => item.slug === (aliases[slug] ?? slug));
}
export const caseHref = (slug: string) => slug ? `/projects/${slug}` : "/projects";

const structure = caseStudies[0];
export const structureProject: ProjectItem = {
  id: "structure-x", slug: structure.slug, title: structure.title, tagline: structure.summary,
  description: "An infrastructure-risk prototype that fuses Autoencoder, LSTM and XGBoost outputs and exposes model explanations with SHAP.",
  architecture: "Simulated telemetry → feature engineering → model inference → risk fusion → SHAP and dashboard",
  category: "AI/ML", techStack: structure.stack, githubUrl: structure.repo, liveUrl: structure.demo,
  featured: true, source: "custom",
};
