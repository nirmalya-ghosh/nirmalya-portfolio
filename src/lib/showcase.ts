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
    summary: "Three models turn simulated infrastructure readings into one risk score. Engineers can trace each signal’s contribution.",
    problem: "A dashboard full of sensor readings can show that something changed without telling an operator which signal deserves attention.",
    role: "I helped turn the risk-analysis workflow into a full-stack, interactive demo with a dashboard and an explainability view.",
    team: "Team Decoders · Nirmalya Ghosh, Aarush Sharma and Md Wasiullah · Echelon 2026 winners",
    decision: "Combine complementary model signals in one interpretable score. Keep the contribution of each signal visible alongside the overall category.",
    limitation: "The prototype uses synthetic telemetry. Validation against real infrastructure data and expert review would be necessary before operational use.",
    stack: ["Python", "FastAPI", "PyTorch", "XGBoost", "SHAP", "Plotly"],
    repo: `${github}/StructureX`, demo: "https://structurex.vercel.app/",
    evidence: [
      { label: "Original Echelon submission", href: `${github}/StructureX/tree/echelon-2026-submission` },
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
    slug: "vitalis", title: "Vitalis", field: "Full-stack engineering · Workforce wellness",
    summary: "Vitalis brings a camera check-in, simulated wellness trends and rule-based alerts into one dashboard for workers and supervisors.",
    problem: "A single check-in gives a supervisor little context. Vitalis explores how a team could review changes over a shift and flag a check-in for follow-up.",
    role: "I built the Vitalis check-in and dashboard prototype. The React interface pairs a camera preview with a rolling timeline and sends periodic scan summaries to a Python API.",
    team: "Adapted from Astra-Care, an earlier astronaut wellness concept.",
    decision: "The dashboard updates every two seconds and attempts to save every fifth update. This reduces API traffic while keeping the chart responsive. Short-lived changes can fall between saved samples.",
    limitation: "Remote photoplethysmography (rPPG) is the intended sensing method. The prototype uses fixed RGB inputs and simulated face detection. Its scores cannot establish health or fitness for work.",
    stack: ["React", "Browser MediaDevices", "Python", "FastAPI", "MongoDB", "pytest"],
    repo: `${github}/vitalis`, demo: "https://vitalisrppg.vercel.app/",
    evidence: [
      { label: "Camera permissions", href: `${github}/vitalis/blob/main/frontend/src/App.js#L1207-L1243` },
      { label: "Simulation logic", href: `${github}/vitalis/blob/main/frontend/src/App.js#L51-L99` },
      { label: "Alert rules", href: `${github}/vitalis/blob/main/frontend/src/App.js#L1620-L1633` },
      { label: "Scan API tests", href: `${github}/vitalis/blob/main/backend/tests/test_vitalis_api.py#L204-L245` },
    ],
    stages: [
      { title: "Camera preview", input: "Browser permission", output: "The browser requests the front camera with audio disabled. A timer simulates face detection once playback starts.", path: "frontend/src/App.js#L1216-L1243" },
      { title: "Rolling timeline", input: "Simulated readings", output: "React retains the latest 20 updates for heart rate, stress and fatigue. Threshold rules trigger notifications.", path: "frontend/src/App.js#L401-L430" },
      { title: "Scan storage", input: "Scan summary", output: "FastAPI timestamps the submitted values, writes a MongoDB record and runs a risk assessment. A separate endpoint retrieves the latest scan.", path: "backend/server.py#L790-L845" },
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
    stack: ["Kotlin", "Jetpack Compose", "Room", "Supabase", "TypeScript"],
    repo: `${github}/PRANSETU`, demo: "https://pransetu-command.vercel.app/",
    evidence: [
      { label: "Merged architecture PR", href: `${github}/PRANSETU/pull/1` },
      { label: "Android CI workflow", href: `${github}/PRANSETU/actions/workflows/android-build.yml` },
      { label: "SOS protocol", href: `${github}/PRANSETU/blob/main/docs/sos-protocol.md` },
    ],
    stages: [
      { title: "Save locally", input: "A citizen’s SOS request", output: "Persistent local record with a stable ID", path: `${android}/data/repository/RoomSosRepository.kt` },
      { title: "Sync", input: "A queued request and a reachable network path", output: "Retryable delivery of the same SOS record", path: `${android}/network/sync/SosSyncWorker.kt` },
      { title: "Track acknowledgment", input: "Local, server and operator state changes", output: "Delivery status shown to the sender", path: `${android}/sos/DeliveryState.kt` },
    ],
  },
  {
    slug: "aadhaarinsight-pro", title: "AadhaarInsight Pro", field: "Reproducible data science",
    summary: "Team Coding Catalysts analyzed over five million aggregate records across 36 regions. The published forecast achieved an R² of 0.53.",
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
  {
    slug: "aws_glitch", title: "AWS GLITCH", field: "Serverless cloud engineering",
    summary: "Club Treasury tracks reimbursement requests, receipts and budget changes for student organizations.",
    problem: "Two reviewers can approve claims against the same remaining balance before either sees the other decision.",
    role: "I worked on the club reimbursement flow, from receipt submission to the review dashboard and budget checks.",
    team: "AWS GLITCH · Club Treasury",
    decision: "The approval transaction checks the budget version and writes the audit record together with the decision.",
    limitation: "The animation illustrates a request. It does not submit a claim or measure production latency.",
    stack: ["TypeScript", "API Gateway", "AWS Lambda", "DynamoDB", "AWS CDK"],
    repo: `${github}/AWS_GLITCH`,
    evidence: [
      {label:"Infrastructure stack",href:`${github}/AWS_GLITCH/blob/main/infra/lib/club-treasury-stack.ts`},
      {label:"Shared tests",href:`${github}/AWS_GLITCH/blob/main/packages/shared/test/shared.test.mjs`},
    ],
    stages: [
      {title:"Route",input:"Request",output:"API Gateway routes requests to the backend.",path:"infra/lib/club-treasury-stack.ts"},
      {title:"Review",input:"Claim",output:"Lambda handlers process claims and reviewer decisions.",path:"services/api/src/handlers/api"},
      {title:"Commit",input:"Decision",output:"A conditional DynamoDB transaction protects the remaining balance.",path:"README.md"},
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
