export interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

/**
 * Builds a deterministic, Sunday-aligned rolling 52-week fallback heatmap ending today.
 * Safe for both client and server execution with zero Node dependencies.
 */
export function buildRollingHeatmap(
  endDateIso = "2026-12-09",
  seedStep = 37,
  seedOffset = 13,
  mod = 19,
  cutoff = 11
): HeatmapDay[] {
  const days: HeatmapDay[] = [];
  const parsedEnd = Date.parse(`${endDateIso}T00:00:00Z`);
  const endUtc = Number.isFinite(parsedEnd)
    ? parsedEnd
    : Date.UTC(2026, 11, 9);
  const startRaw = endUtc - 363 * 86400000;
  const startDay = new Date(startRaw).getUTCDay();
  const startUtc = startRaw - startDay * 86400000;
  const totalDays = Math.floor((endUtc - startUtc) / 86400000) + 1;

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(startUtc + i * 86400000).toISOString().slice(0, 10);
    const seed = (i * seedStep + seedOffset) % mod;
    const count = seed < cutoff ? 0 : seed < cutoff + 4 ? 2 : seed < cutoff + 6 ? 5 : seed === cutoff + 6 ? 8 : 11;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 8 ? 3 : 4;
    days.push({ date: d, count, level });
  }
  return days;
}
