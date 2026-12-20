async function call(payload: object) {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  const secret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET?.trim();
  if (!url || !secret || new URL(url).protocol !== "https:") throw Error();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, secret }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error();
  return (await res.text()).trim();
}
export async function syncSessionToSheet(
  sessionId: string,
  row: (string | number)[],
  version: number,
  details?: object,
) {
  const safe = row.map((x) => (typeof x === "string" && /^\s*[=+@-]/.test(x) ? "'" + x : x));
  return (
    (await call({
      sessionId,
      row: safe,
      version,
      details: process.env.SHEETS_PROTOCOL === "2" ? details : undefined,
    })) === "OK"
  );
}
export async function sheetAudit(expected: { id: string; version: number; pageViews?: number; excluded?: boolean }[]) {
  if (process.env.SHEETS_PROTOCOL !== "2") return "Requires v2 Apps Script. No rows changed.";
  try {
    return JSON.parse(await call({ audit: true, expected }));
  } catch {
    return "Sheet unavailable";
  }
}
