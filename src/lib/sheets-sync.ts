// Pushes one upserted row per session to the private Google Sheet via Apps Script Web App.
export async function syncSessionToSheet(
  sessionId: string,
  row: (string | number)[],
): Promise<boolean> {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  const secret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET?.trim();
  if (!url || !secret) return false;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const res = await fetch(parsed.href, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, sessionId, row }),
      signal: AbortSignal.timeout(7000),
    });
    return res.ok;
  } catch {
    console.error("Google Sheets analytics sync failed");
    return false;
  }
}
