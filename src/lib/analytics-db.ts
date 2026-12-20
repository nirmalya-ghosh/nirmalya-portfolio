import { supabasePortfolioTable } from "./security-store";
import type { Entry } from "./insights";
export type Session = {
  id: string;
  visitor: string;
  history: Entry[];
  totals: Record<string, number>;
  depth: number;
  active: number;
  state: string;
  category: string;
  started: string;
  seen: string;
  version: number;
  duplicates: number;
  merges: number;
  last_path: string;
};
export type Job = {
  session: string;
  kind: string;
  version: number;
  status: string;
  token: string;
  attempts: number;
  synced?: string;
  error?: string;
};
export type Review = { session: string; visitor: string; excluded: boolean; changed: string };
export async function db<T>(path: string, body?: object, method = body ? "POST" : "GET", signal?: AbortSignal): Promise<T> {
  const table = supabasePortfolioTable();
  if (!table) throw Error("Missing analytics configuration");
  const res = await fetch(table.url.replace(/[^/]+$/, path), {
    method,
    cache: "no-store",
    signal: signal ?? AbortSignal.timeout(10000),
    headers: { ...table.headers, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw Error("Analytics storage " + res.status);
  const text = await res.text();
  return JSON.parse(text || "null");
}
export async function all<T>(path: string, signal?: AbortSignal) {
  const rows: T[] = [];
  for (;;) {
    const page = await db<T[]>(path + "&limit=500&offset=" + rows.length, undefined, "GET", signal);
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}
export function history(s: Session): Entry[] {
  const last = s.history.at(-1);
  if (!last) return [];
  return [
    ...s.history,
    {
      ...last,
      event: s.id,
      tech: undefined,
      kind: s.state === "FINALISED" ? "summary" : "activity",
      path: s.last_path || last.path,
      at: s.seen,
      times: s.totals,
      depth: s.depth,
      clicks: [],
    },
  ];
}
export async function snapshot() {
  const [sessions, legacy, reviews] = await Promise.all([
    all<Session>("ng_sessions?order=id"),
    all<{ data: Entry }>("nirmalya_portfolio_store?id=like.visit-*&select=data&order=id"),
    all<Review>("ng_review?order=changed.asc,operation"),
  ]);
  const reviewed = new Map(reviews.map((r) => [r.session, r.excluded]));
  const eligible = sessions.filter((s) => s.state !== "EXCLUDED" && s.category === "Visitor");
  const ids = new Set(sessions.map((s) => s.id));
  const old = legacy
    .map((r) => r.data)
    .filter((e) => !ids.has(e.session) && !reviewed.get(e.session) && e.trafficClass !== "Likely Owner");
  const entries = [...new Map([...old, ...eligible.flatMap(history)].map((e) => [e.event, e])).values()].sort(
    (a, b) => Date.parse(b.at) - Date.parse(a.at) || a.event.localeCompare(b.event),
  );
  return { sessions, legacy, reviews, entries, eligible };
}
