import { createHash } from "node:crypto";

const LOCAL_CLAIMS = new Map<string, number>();

export function supabasePortfolioTable() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    url: `${url}/rest/v1/nirmalya_portfolio_store`,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  };
}

// The store's unique id makes each claim atomic across Vercel instances.
export async function claimSecuritySlot(
  scope: "passkey" | "contact",
  value: string,
  expiresAt: number,
): Promise<boolean> {
  if (expiresAt <= Date.now()) return false;
  const digest = createHash("sha256").update(value).digest("hex");
  const id = `security-${scope}-${digest}`;
  const expires = new Date(expiresAt).toISOString();
  const table = supabasePortfolioTable();
  if (!table) {
    if (process.env.VERCEL) throw new Error("Security storage unavailable");
    for (const [key, expiry] of LOCAL_CLAIMS) {
      if (expiry <= Date.now()) LOCAL_CLAIMS.delete(key);
    }
    if (LOCAL_CLAIMS.has(id)) return false;
    LOCAL_CLAIMS.set(id, expiresAt);
    return true;
  }

  const response = await fetch(`${table.url}?select=id&on_conflict=id`, {
    method: "POST",
    headers: { ...table.headers, "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ id, data: {}, updated_at: expires }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Security storage unavailable");
  const inserted = (await response.json()) as { id: string }[];
  if (inserted.length === 0) return false;

  const cleanup = new URLSearchParams({
    id: `like.security-${scope}-*`,
    updated_at: `lt.${new Date(Date.now() - 60 * 60 * 1000).toISOString()}`,
  });
  // Claims are already expired before this cleanup runs.
  await fetch(`${table.url}?${cleanup}`, {
    method: "DELETE",
    headers: table.headers,
    signal: AbortSignal.timeout(1500),
  }).catch(() => {});
  return true;
}
