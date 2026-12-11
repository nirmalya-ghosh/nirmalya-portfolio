export type ThemeMode = "dark" | "light";

export interface SkillItem {
  id: string;
  name: string;
  category: "AI & Data" | "DSA & Core" | "Full-Stack" | "Security & DevOps";
  level: string;
  proficiency?: number;
  iconKey?: string;
  iconUrl?: string;
}

export interface EducationItem {
  id: string;
  period: string;
  institution: string;
  degree: string;
  details: string[];
}

export interface BuildProcessStep {
  id: string;
  step: string;
  title: string;
  summary?: string;
  description: string;
  tags?: string[];
}

export interface QuickFactItem {
  id: string;
  label: string;
  value: string;
  detail: string;
  icon?: "location" | "focus" | "languages" | "availability" | "mindset" | "lifestyle";
  spanFull?: boolean;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  architecture?: string;
  category: "AI/ML" | "Full-Stack" | "Systems & DSA" | "Security" | "Other";
  techStack: string[];
  githubUrl: string;
  liveUrl?: string;
  bannerImage?: string;
  featured: boolean;
  hidden?: boolean;
  source: "github" | "custom";
  stars?: number;
  forks?: number;
  language?: string | null;
  updatedAt?: string;
  metrics?: { label: string; value: string }[];
}

export interface CertificationAchievement {
  id: string;
  title: string;
  issuer: string;
  date: string;
  type: "Certification" | "Achievement" | "Contest" | "Hackathon";
  summary: string;
  imageUrl?: string;
  pdfUrl?: string;
  linkedinPostUrl?: string;
  credentialUrl?: string;
  skills: string[];
  featured?: boolean;
}

export interface SiteContent {
  brandMark: string;
  fullName: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  availabilityText: string;
  aboutLead?: string;
  aboutParagraphs: string[];
  aboutHighlights?: string[];
  quickFacts?: QuickFactItem[];
  nowBuilding: {
    title: string;
    detail: string;
    tag: string;
  }[];
  directionPillars: {
    id: string;
    title: string;
    description: string;
  }[];
  education: EducationItem[];
  buildProcess?: BuildProcessStep[];
  skills: SkillItem[];
  contact: {
    email: string;
    phone: string;
    whatsapp: string;
    githubUsername: string;
    githubUrl: string;
    linkedinUrl: string;
    leetcodeUsername: string;
    leetcodeUrl: string;
    resumeUrl: string;
    openTo: string[];
  };
  sectionCopy?: {
    proofEyebrow: string;
    proofHeading: string;
    featuredEyebrow: string;
    featuredHeading: string;
    aboutEyebrow: string;
    aboutHeading: string;
    buildProcessEyebrow?: string;
    skillsEyebrow: string;
    skillsHeading: string;
    certificationsEyebrow?: string;
    certificationsHeading?: string;
    educationEyebrow: string;
    educationHeading: string;
    contactEyebrow: string;
    contactHeading: string;
    contactDescription: string;
    footerText: string;
  };
}

export interface LeetCodeStats {
  username: string;
  totalSolved: number;
  totalQuestions: number;
  easySolved: number;
  easyTotal: number;
  mediumSolved: number;
  mediumTotal: number;
  hardSolved: number;
  hardTotal: number;
  contestRating: number;
  peakRating: number;
  badgeName: string;
  topPercentage: number;
  globalRanking: number;
  contestsAttended: number;
  activeDays: number;
  maxStreak: number;
  yearlySubmissions: number;
  languages: { name: string; solved: number }[];
  topics: { name: string; solved: number; tier: "Fundamental" | "Intermediate" | "Advanced" }[];
  badges: string[];
  submissionCalendar: Record<string, number>;
  source: "live" | "fallback";
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
  receivedAt: string;
}

export interface PortfolioStore {
  content: SiteContent;
  customProjects: ProjectItem[];
  githubOverrides: Record<string, Partial<ProjectItem>>;
  certifications: CertificationAchievement[];
  contactMessages?: ContactMessage[];
  encryptedFaceTemplates?: {
    id: string;
    label: string;
    iv: string;
    authTag: string;
    ciphertext: string;
    sha256: string;
    sampleCount: number;
    createdAt: string;
  }[];
  biometricLockout?: {
    failedAttempts: number;
    lockedUntil?: number;
  };
  webauthnCredentials: {
    id: string;
    publicKey: string; // base64url
    counter: number;
    rpID?: string;
    transports?: string[];
    deviceLabel: string;
    createdAt: string;
  }[];
  currentChallenge?: string;
}
