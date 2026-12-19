export const sections = [
  "hero",
  "selected-work",
  "journey",
  "proof",
  "projects",
  "internships",
  "certifications",
  "process",
  "skills",
  "contact",
];
export const actions = [
  "Resume",
  "Assistant",
  "GitHub",
  "LinkedIn",
  "LeetCode",
  "Email",
  "Phone",
  "External link",
  "Download",
  "Case study",
  "Contact sent",
];
export type VisitEvent = {
  visitor: string;
  session: string;
  event: string;
  kind: "start" | "page" | "activity" | "summary";
  path: string;
  source: string;
  campaign: string;
  depth: number;
  times: Record<string, number>;
  clicks: string[];
};
export type Entry = VisitEvent & {
  at: string;
  country: string;
  device: string;
  browser: string;
};

export function ist(at: string) {
  return (
    new Date(at).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "medium",
    }) + " IST"
  );
}

export function ranked(values: Record<string, number>) {
  return Object.entries(values).sort((a, b) => b[1] - a[1]);
}

export function duration(seconds: number) {
  return Math.floor(seconds / 60) + "m " + (seconds % 60) + "s";
}
